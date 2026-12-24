import mongoose from 'mongoose'
import { TableSession } from '../models/TableSession.js'
import { Order } from '../models/Order.js'
import { ServiceRequest } from '../models/ServiceRequest.js'
import { Bill } from '../models/Bill.js'
import { getNextSequence } from '../models/Counter.js'
import { getIO } from '../config/socket.js'
import { recalculateSessionTotals } from '../utils/orderCalculations.js'
import { syncOrderToGoogleSheet, syncPaymentToGoogleSheet } from '../utils/googleSheetsService.js'
import { Restaurant } from '../models/Restaurant.js'
import { buildReceiptHtml, sendEmail, getEmailServiceStatus } from '../utils/emailService.js'

/**
 * @route   GET /api/sessions/:id
 * @desc    Get session details with all non-cancelled orders and totals
 * @access  Owner, Manager, Reception
 */
export const getSessionById = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID' })
    }

    // Always filter by both session _id AND restaurantId (tenant isolation)
    const session = await TableSession.findOne({
      _id: id,
      restaurantId,
    })

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' })
    }

    // Fetch all non-cancelled orders for this session
    const orders = await Order.find({
      sessionId: session._id,
      restaurantId,
      status: { $ne: 'cancelled' },
    }).sort({ createdAt: 1 })

    // Fetch latest customer bill payment request created within this session (if any)
    const latestBillReq = await ServiceRequest.findOne({
      restaurantId,
      tableNumber: session.tableNumber,
      type: 'bill_request',
      createdAt: { $gte: session.createdAt },
    })
      .sort({ createdAt: -1 })
      .lean()

    return res.status(200).json({
      success: true,
      session: {
        id: session._id,
        tableId: session.tableId,
        tableNumber: session.tableNumber,
        status: session.status,
        customerName: session.customerName,
        customerPhone: session.customerPhone,
        subtotal: session.subtotal,
        tax: session.tax,
        serviceCharge: session.serviceCharge,
        couponCode: session.couponCode || '',
        discountAmount: session.discountAmount || 0,
        tipAmount: session.tipAmount || 0,
        total: session.total,
        paymentMethod: session.paymentMethod,
        paymentStatus: session.paymentStatus,
        paidAt: session.paidAt,
        paidBy: session.paidBy,
        paidByName: session.paidByName,
        requestedPayment: latestBillReq?.paymentMethod
          ? {
              requestId: latestBillReq._id,
              method: latestBillReq.paymentMethod,
              amount: latestBillReq.amount || 0,
              tipAmount: latestBillReq.tipAmount || 0,
              splitWays: latestBillReq.splitWays || 1,
              payerName: latestBillReq.payerName || '',
              status: latestBillReq.status,
              requestedAt: latestBillReq.createdAt,
            }
          : null,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        orders: orders.map((o) => ({
          id: o._id,
          orderNumber: o.orderNumber,
          status: o.status,
          note: o.note,
          isReorder: o.isReorder,
          createdAt: o.createdAt,
          items: o.items.map((it) => ({
            name: it.name,
            price: it.price,
            quantity: it.quantity,
            spiceLevel: it.spiceLevel || '',
            selectedSize: it.selectedSize?.name
              ? { name: it.selectedSize.name, price: it.selectedSize.price || 0 }
              : null,
            extras: it.extras || [],
            selectedDeals: it.selectedDeals || [],
            notes: it.notes || '',
          })),
        })),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/sessions/:id/pay
 * @desc    Take payment and close table session atomically
 * @access  Owner, Manager, Reception
 */
export const paySession = async (req, res, next) => {
  try {
    const { id } = req.params
    const { method, force } = req.body
    const restaurantId = req.user.restaurantId

    const allowedMethods = ['cash', 'upi', 'card', 'bank_transfer']
    if (!method || !allowedMethods.includes(method)) {
      return res.status(400).json({
        success: false,
        message: `Payment method must be one of: ${allowedMethods.join(', ')}`,
      })
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID' })
    }

    // 1. Check if session exists in this tenant
    const session = await TableSession.findOne({
      _id: id,
      restaurantId,
    })

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' })
    }

    // 2. Recalculate totals on the server first
    await recalculateSessionTotals(session._id)

    // 3. Find all non-cancelled orders for this session
    const orders = await Order.find({
      sessionId: session._id,
      restaurantId,
      status: { $ne: 'cancelled' },
    })

    // If any non-cancelled order is not "served" and force is not true, return 409
    const pendingOrders = orders.filter((o) => o.status !== 'served')
    if (pendingOrders.length > 0 && !force) {
      return res.status(409).json({
        success: false,
        code: 'ORDERS_PENDING',
        message: 'Some orders for this table have not been served yet.',
        pendingOrders: pendingOrders.map((o) => ({
          orderNumber: o.orderNumber,
          status: o.status,
          items: o.items.map((it) => `${it.quantity}x ${it.name}`).join(', '),
        })),
      })
    }

    // 4. Update atomically with condition status in ['open', 'billed'] and paymentStatus = 'pending'
    // so paying twice is impossible (second call returns 409 "Already paid")
    const updatedSession = await TableSession.findOneAndUpdate(
      {
        _id: id,
        restaurantId,
        status: { $in: ['open', 'billed'] },
        paymentStatus: 'pending',
      },
      {
        $set: {
          paymentMethod: method,
          paymentStatus: 'paid',
          paidAt: new Date(),
          paidBy: req.user._id,
          paidByName: req.user.name || '',
          status: 'closed',
          lastActivityAt: new Date(),
        },
      },
      { new: true }
    )

    if (!updatedSession) {
      return res.status(409).json({
        success: false,
        message: 'This session has already been paid or closed',
      })
    }

    const io = getIO()

    // 5. Force-close ghost orders: if force is true and there were unserved orders, mark them served
    if (force && pendingOrders.length > 0) {
      for (const pOrd of pendingOrders) {
        pOrd.status = 'served'
        pOrd.autoClosed = true
        await pOrd.save()

        if (io) {
          const ordPayload = {
            orderId: pOrd._id.toString(),
            orderNumber: pOrd.orderNumber,
            status: 'served',
            autoClosed: true,
          }
          io.to(`restaurant:${restaurantId.toString()}`).emit('order:updated', ordPayload)
          io.to(`session:${updatedSession._id.toString()}`).emit('order:updated', ordPayload)
        }
      }
    }

    // 5b. Clear pending bill payment requests for this table so Waiter Station stays in sync
    const pendingBillReqs = await ServiceRequest.find({
      restaurantId,
      tableNumber: updatedSession.tableNumber,
      type: 'bill_request',
      status: 'pending',
    })
    if (pendingBillReqs.length > 0) {
      await ServiceRequest.updateMany(
        { _id: { $in: pendingBillReqs.map((r) => r._id) } },
        { $set: { status: 'done', doneAt: new Date() } }
      )
      if (io) {
        for (const r of pendingBillReqs) {
          io.to(`restaurant:${restaurantId.toString()}`).emit('service_request:updated', {
            requestId: r._id.toString(),
            status: 'done',
          })
        }
      }
    }

    // 6. Emit Socket.io "session:closed" { sessionId, tableNumber } to staff and customer session rooms
    if (io) {
      const closedPayload = {
        sessionId: updatedSession._id.toString(),
        tableNumber: updatedSession.tableNumber,
      }
      io.to(`restaurant:${restaurantId.toString()}`).emit('session:closed', closedPayload)
      io.to(`session:${updatedSession._id.toString()}`).emit('session:closed', closedPayload)
    }

    // 6b. Permanently record the settled bill in MongoDB Bills collection
    try {
      const existingBill = await Bill.findOne({ sessionId: updatedSession._id, restaurantId })
      const flatItems = []
      for (const ord of orders) {
        for (const it of ord.items || []) {
          const base = Number(it.price) || 0
          const size = Number(it.selectedSize?.price) || 0
          const extras = (it.extras || []).reduce((s, ex) => s + (Number(ex?.price) || 0), 0)
          const deals = (it.selectedDeals || []).reduce((s, dl) => s + (Number(dl?.price) || 0), 0)
          flatItems.push({
            menuItemId: it.menuItemId || null,
            name: it.name,
            price: Number((base + size + extras + deals).toFixed(2)),
            quantity: Number(it.quantity) || 1,
            note: it.notes || '',
          })
        }
      }
      if (!existingBill) {
        const seq = await getNextSequence(restaurantId, 'billNumber')
        await Bill.create({
          restaurantId,
          billNumber: `B-${seq}`,
          sessionId: updatedSession._id,
          tableNumber: updatedSession.tableNumber,
          customerName: updatedSession.customerName || '',
          customerPhone: updatedSession.customerPhone || '',
          items: flatItems,
          subtotal: Number((updatedSession.subtotal || 0).toFixed(2)),
          tax: Number((updatedSession.tax || 0).toFixed(2)),
          serviceCharge: Number((updatedSession.serviceCharge || 0).toFixed(2)),
          discountAmount: Number((updatedSession.discountAmount || 0).toFixed(2)),
          tipAmount: Number((updatedSession.tipAmount || 0).toFixed(2)),
          total: Number(((updatedSession.total || 0) + (updatedSession.tipAmount || 0)).toFixed(2)),
          paymentStatus: 'paid',
          paymentMethod: updatedSession.paymentMethod,
          source: 'table_qr',
          paidAt: updatedSession.paidAt,
          paidBy: req.user._id,
          paidByName: req.user.name || '',
          createdBy: req.user._id,
          createdByName: req.user.name || '',
        })
      } else {
        existingBill.paymentStatus = 'paid'
        existingBill.paymentMethod = updatedSession.paymentMethod
        existingBill.paidAt = updatedSession.paidAt
        existingBill.paidBy = req.user._id
        existingBill.paidByName = req.user.name || ''
        await existingBill.save()
      }
    } catch (billErr) {
      console.error('Failed to persist Bill record on session pay:', billErr.message)
    }

    // 7. Non-blocking Google Sheets payment + order rows update (backfills customerName/phone if entered at bill time)
    void syncPaymentToGoogleSheet(restaurantId, updatedSession)
    if (updatedSession.customerName || updatedSession.customerPhone) {
      for (const ord of orders) {
        void syncOrderToGoogleSheet(restaurantId, ord, updatedSession)
      }
    }

    // 8. Auto-send digital receipt email ONLY after payment is confirmed (non-blocking)
    if (updatedSession.customerEmail && getEmailServiceStatus().ready) {
      void (async () => {
        try {
          const rest = await Restaurant.findById(restaurantId)
            .select('name address city phone')
            .lean()
          const html = buildReceiptHtml({
            restaurantName: rest?.name || 'Cafe',
            restaurantAddress: [rest?.address, rest?.city].filter(Boolean).join(', '),
            restaurantPhone: rest?.phone || '',
            tableNumber: updatedSession.tableNumber,
            customerName: updatedSession.customerName || '',
            orders,
            subtotal: updatedSession.subtotal || 0,
            tax: updatedSession.tax || 0,
            serviceCharge: updatedSession.serviceCharge || 0,
            discountAmount: updatedSession.discountAmount || 0,
            couponCode: updatedSession.couponCode || '',
            tipAmount: updatedSession.tipAmount || 0,
            total: Number(((updatedSession.total || 0) + (updatedSession.tipAmount || 0)).toFixed(2)),
            paymentMethod: updatedSession.paymentMethod,
            issuedAt: updatedSession.paidAt || new Date(),
          })
          await sendEmail({
            to: updatedSession.customerEmail,
            subject: `Payment Receipt — ${rest?.name || 'Cafe'} (Table ${updatedSession.tableNumber})`,
            html,
          })
        } catch (emailErr) {
          console.warn('Auto payment receipt email skipped:', emailErr.message)
        }
      })()
    }

    // Return sanitized session without sessionToken or internal tokens
    return res.status(200).json({
      success: true,
      message: 'Payment recorded and session closed successfully',
      session: {
        id: updatedSession._id,
        tableId: updatedSession.tableId,
        tableNumber: updatedSession.tableNumber,
        status: updatedSession.status,
        paymentMethod: updatedSession.paymentMethod,
        paymentStatus: updatedSession.paymentStatus,
        paidAt: updatedSession.paidAt,
        paidBy: updatedSession.paidBy,
        paidByName: updatedSession.paidByName,
        subtotal: updatedSession.subtotal,
        tax: updatedSession.tax,
        serviceCharge: updatedSession.serviceCharge,
        total: updatedSession.total,
      },
    })
  } catch (error) {
    next(error)
  }
}
