import mongoose from 'mongoose'
import QRCode from 'qrcode'
import { Bill } from '../models/Bill.js'
import { Restaurant } from '../models/Restaurant.js'
import { MenuItem } from '../models/MenuItem.js'
import { TableSession } from '../models/TableSession.js'
import { Order } from '../models/Order.js'
import { ServiceRequest } from '../models/ServiceRequest.js'
import { Customer, pickAvatarColor } from '../models/Customer.js'
import { getNextSequence } from '../models/Counter.js'
import { getIO } from '../config/socket.js'
import { syncPaymentToGoogleSheet } from '../utils/googleSheetsService.js'

const ALLOWED_METHODS = ['cash', 'upi', 'card', 'bank_transfer']

const serializeBill = (b) => ({
  id: b._id,
  billNumber: b.billNumber,
  sessionId: b.sessionId || null,
  tableNumber: b.tableNumber || 'Walk-in',
  customerName: b.customerName || '',
  customerPhone: b.customerPhone || '',
  notes: b.notes || '',
  items: b.items || [],
  subtotal: Number((b.subtotal || 0).toFixed(2)),
  taxPercent: b.taxPercent || 0,
  tax: Number((b.tax || 0).toFixed(2)),
  serviceChargePercent: b.serviceChargePercent || 0,
  serviceCharge: Number((b.serviceCharge || 0).toFixed(2)),
  discountAmount: Number((b.discountAmount || 0).toFixed(2)),
  tipAmount: Number((b.tipAmount || 0).toFixed(2)),
  total: Number((b.total || 0).toFixed(2)),
  paymentStatus: b.paymentStatus,
  paymentMethod: b.paymentMethod || '',
  source: b.source || 'manual',
  paidAt: b.paidAt || null,
  paidByName: b.paidByName || '',
  createdByName: b.createdByName || '',
  createdAt: b.createdAt,
})

/**
 * @route   GET /api/bills?status=all|paid|unpaid
 * @desc    Get saved bills + currently open/unpaid table sessions
 * @access  Owner, Manager, Reception
 */
export const listBills = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const statusFilter = String(req.query.status || 'all').toLowerCase()

    const query = { restaurantId }
    if (statusFilter === 'paid') {
      query.paymentStatus = 'paid'
    } else if (statusFilter === 'unpaid' || statusFilter === 'pending') {
      query.paymentStatus = { $in: ['unpaid', 'pending'] }
    }

    const bills = await Bill.find(query).sort({ createdAt: -1 }).limit(200).lean()

    // Also include active/unpaid TableSessions so admin clearly sees anyone who scanned & hasn't paid yet
    const openSessions = await TableSession.find({
      restaurantId,
      status: { $in: ['open', 'billed'] },
      paymentStatus: 'pending',
    })
      .sort({ createdAt: -1 })
      .lean()

    const openSessionIds = openSessions.map((s) => s._id)
    const sessionOrders = openSessionIds.length
      ? await Order.find({
          restaurantId,
          sessionId: { $in: openSessionIds },
          status: { $ne: 'cancelled' },
        })
          .select('sessionId orderNumber items status')
          .lean()
      : []

    const billReqs = openSessions.length
      ? await ServiceRequest.find({
          restaurantId,
          type: 'bill_request',
          status: 'pending',
        })
          .sort({ createdAt: -1 })
          .lean()
      : []

    const ordersBySession = new Map()
    for (const o of sessionOrders) {
      const k = o.sessionId.toString()
      if (!ordersBySession.has(k)) ordersBySession.set(k, [])
      ordersBySession.get(k).push(o)
    }

    const unpaidSessions = openSessions.map((s) => {
      const orders = ordersBySession.get(s._id.toString()) || []
      const reqMatch = billReqs.find(
        (r) => String(r.tableNumber) === String(s.tableNumber)
      )
      return {
        sessionId: s._id,
        tableNumber: s.tableNumber,
        customerName: s.customerName || '',
        customerPhone: s.customerPhone || '',
        subtotal: Number((s.subtotal || 0).toFixed(2)),
        tax: Number((s.tax || 0).toFixed(2)),
        serviceCharge: Number((s.serviceCharge || 0).toFixed(2)),
        discountAmount: Number((s.discountAmount || 0).toFixed(2)),
        tipAmount: Number((s.tipAmount || 0).toFixed(2)),
        total: Number(((s.total || 0) + (s.tipAmount || 0)).toFixed(2)),
        ordersCount: orders.length,
        requestedMethod: reqMatch?.paymentMethod || '',
        paymentStatus: 'unpaid',
        createdAt: s.createdAt,
        lastActivityAt: s.lastActivityAt,
      }
    })

    // Summary stats
    const allBillsForStats = await Bill.find({ restaurantId }).select('paymentStatus paymentMethod total').lean()
    const stats = {
      paidCount: 0,
      unpaidCount: unpaidSessions.length,
      paidTotal: 0,
      cashTotal: 0,
      onlineTotal: 0,
      unpaidTotal: unpaidSessions.reduce((sum, s) => sum + s.total, 0),
    }
    for (const b of allBillsForStats) {
      if (b.paymentStatus === 'paid') {
        stats.paidCount += 1
        stats.paidTotal += Number(b.total) || 0
        if (b.paymentMethod === 'cash') stats.cashTotal += Number(b.total) || 0
        else stats.onlineTotal += Number(b.total) || 0
      } else {
        stats.unpaidCount += 1
        stats.unpaidTotal += Number(b.total) || 0
      }
    }

    stats.paidTotal = Number(stats.paidTotal.toFixed(2))
    stats.cashTotal = Number(stats.cashTotal.toFixed(2))
    stats.onlineTotal = Number(stats.onlineTotal.toFixed(2))
    stats.unpaidTotal = Number(stats.unpaidTotal.toFixed(2))

    return res.status(200).json({
      success: true,
      bills: bills.map(serializeBill),
      unpaidSessions,
      stats,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/bills
 * @desc    Create a manual bill by selecting items from the menu (saves in DB)
 * @access  Owner, Manager, Reception
 */
export const createBill = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const {
      items = [],
      tableNumber = 'Walk-in',
      customerName = '',
      customerPhone = '',
      discountAmount = 0,
      notes = '',
      paymentStatus = 'unpaid',
      paymentMethod = '',
    } = req.body || {}

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one item to create a bill.',
      })
    }

    const restaurant = await Restaurant.findById(restaurantId).lean()
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    // Lookup menu items server-side to guarantee accurate prices
    const validIds = items
      .map((it) => it.menuItemId)
      .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id))

    const dbItems = validIds.length
      ? await MenuItem.find({ restaurantId, _id: { $in: validIds } }).lean()
      : []
    const dbMap = new Map(dbItems.map((d) => [d._id.toString(), d]))

    let subtotalPaise = 0
    const normalizedItems = []

    for (const raw of items) {
      const qty = Math.max(1, Math.min(99, parseInt(raw.quantity, 10) || 1))
      const dbMatch = raw.menuItemId ? dbMap.get(String(raw.menuItemId)) : null

      const name = dbMatch ? dbMatch.name : String(raw.name || '').trim().slice(0, 100)
      const price = dbMatch ? Number(dbMatch.price) : Math.max(0, Number(raw.price) || 0)

      if (!name) continue

      subtotalPaise += Math.round(price * 100) * qty
      normalizedItems.push({
        menuItemId: dbMatch ? dbMatch._id : null,
        name,
        price: Number(price.toFixed(2)),
        quantity: qty,
        note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 200) : '',
      })
    }

    if (normalizedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid items found for this bill.',
      })
    }

    const taxPercent = Number(restaurant.settings?.taxPercent) || 0
    const serviceChargePercent = Number(restaurant.settings?.serviceChargePercent) || 0
    const discountPaise = Math.max(0, Math.min(subtotalPaise, Math.round((Number(discountAmount) || 0) * 100)))
    const taxablePaise = Math.max(0, subtotalPaise - discountPaise)
    const taxPaise = Math.round((taxablePaise * taxPercent) / 100)
    const servicePaise = Math.round((taxablePaise * serviceChargePercent) / 100)
    const totalPaise = taxablePaise + taxPaise + servicePaise

    const isPaid = paymentStatus === 'paid'
    const normalizedMethod = isPaid
      ? ALLOWED_METHODS.includes(String(paymentMethod).toLowerCase())
        ? String(paymentMethod).toLowerCase()
        : 'cash'
      : ''

    const seq = await getNextSequence(restaurantId, 'billNumber')
    const billNumber = `B-${seq}`

    const bill = await Bill.create({
      restaurantId,
      billNumber,
      tableNumber: String(tableNumber || 'Walk-in').trim().slice(0, 30),
      customerName: String(customerName || '').trim().slice(0, 80),
      customerPhone: String(customerPhone || '').trim().slice(0, 20),
      notes: String(notes || '').trim().slice(0, 300),
      items: normalizedItems,
      subtotal: Number((subtotalPaise / 100).toFixed(2)),
      taxPercent,
      tax: Number((taxPaise / 100).toFixed(2)),
      serviceChargePercent,
      serviceCharge: Number((servicePaise / 100).toFixed(2)),
      discountAmount: Number((discountPaise / 100).toFixed(2)),
      total: Number((totalPaise / 100).toFixed(2)),
      paymentStatus: isPaid ? 'paid' : 'unpaid',
      paymentMethod: normalizedMethod,
      source: 'manual',
      paidAt: isPaid ? new Date() : null,
      paidBy: isPaid ? req.user._id : null,
      paidByName: isPaid ? req.user.name || '' : '',
      createdBy: req.user._id,
      createdByName: req.user.name || '',
    })

    // Upsert customer profile into Guests directory when phone is entered on manual bill
    let normalizedPhone = String(customerPhone || '').replace(/[\s\-()]/g, '')
    if (normalizedPhone.startsWith('+91') && normalizedPhone.length === 13) {
      normalizedPhone = normalizedPhone.slice(3)
    } else if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
      normalizedPhone = normalizedPhone.slice(2)
    } else if (normalizedPhone.startsWith('0') && normalizedPhone.length === 11) {
      normalizedPhone = normalizedPhone.slice(1)
    }

    if (/^[6-9][0-9]{9}$/.test(normalizedPhone)) {
      try {
        const cleanName = String(customerName || '').trim().slice(0, 80)
        const existingCustomer = await Customer.findOne({
          restaurantId,
          phone: normalizedPhone,
        })
        if (!existingCustomer) {
          await Customer.create({
            restaurantId,
            phone: normalizedPhone,
            name: cleanName || 'Guest',
            avatarColor: pickAvatarColor(normalizedPhone + cleanName),
            visitCount: 1,
            totalOrders: 1,
            totalSpentPaise: totalPaise,
            firstVisitAt: new Date(),
            lastVisitAt: new Date(),
            lastTableNumber: bill.tableNumber,
          })
        } else {
          if (cleanName) existingCustomer.name = cleanName
          existingCustomer.visitCount = (existingCustomer.visitCount || 0) + 1
          existingCustomer.totalOrders = (existingCustomer.totalOrders || 0) + 1
          existingCustomer.totalSpentPaise = (existingCustomer.totalSpentPaise || 0) + totalPaise
          existingCustomer.lastVisitAt = new Date()
          existingCustomer.lastTableNumber = bill.tableNumber
          await existingCustomer.save()
        }
      } catch (custErr) {
        console.warn('Manual bill guest upsert skipped:', custErr.message)
      }
    }

    // Sync paid manual bill to Google Sheets in background
    if (isPaid) {
      void syncPaymentToGoogleSheet(restaurantId, {
        _id: bill._id,
        tableNumber: bill.tableNumber,
        customerName: bill.customerName,
        customerPhone: bill.customerPhone,
        subtotal: bill.subtotal,
        tax: bill.tax,
        serviceCharge: bill.serviceCharge,
        discountAmount: bill.discountAmount,
        tipAmount: 0,
        total: bill.total,
        paymentMethod: bill.paymentMethod,
        paidAt: bill.paidAt,
        paidByName: bill.paidByName,
      })
    }

    return res.status(201).json({
      success: true,
      message: isPaid
        ? `Bill ${billNumber} saved & marked paid (${normalizedMethod.toUpperCase()})`
        : `Bill ${billNumber} saved as Unpaid`,
      bill: serializeBill(bill),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/bills/:id/pay
 * @desc    Manually mark a saved bill as paid (Cash / UPI / Card / Bank Transfer).
 *          If linked to an active TableSession, automatically frees the table!
 * @access  Owner, Manager, Reception
 */
export const payBill = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const { id } = req.params
    const method = String(req.body?.method || 'cash').toLowerCase().trim()

    if (!ALLOWED_METHODS.includes(method)) {
      return res.status(400).json({
        success: false,
        message: `Payment method must be one of: ${ALLOWED_METHODS.join(', ')}`,
      })
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid bill ID' })
    }

    const bill = await Bill.findOneAndUpdate(
      { _id: id, restaurantId, paymentStatus: { $ne: 'paid' } },
      {
        $set: {
          paymentStatus: 'paid',
          paymentMethod: method,
          paidAt: new Date(),
          paidBy: req.user._id,
          paidByName: req.user.name || '',
        },
      },
      { new: true }
    )

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found or already paid',
      })
    }

    // If linked to an open TableSession, close it so the table becomes free immediately
    if (bill.sessionId) {
      const closedSession = await TableSession.findOneAndUpdate(
        { _id: bill.sessionId, restaurantId, status: { $in: ['open', 'billed'] } },
        {
          $set: {
            paymentMethod: method,
            paymentStatus: 'paid',
            paidAt: bill.paidAt,
            paidBy: req.user._id,
            paidByName: req.user.name || '',
            status: 'closed',
            lastActivityAt: new Date(),
          },
        },
        { new: true }
      )
      if (closedSession) {
        const io = getIO()
        if (io) {
          const payload = {
            sessionId: closedSession._id.toString(),
            tableNumber: closedSession.tableNumber,
          }
          io.to(`restaurant:${restaurantId.toString()}`).emit('session:closed', payload)
          io.to(`session:${closedSession._id.toString()}`).emit('session:closed', payload)
        }
      }
    }

    void syncPaymentToGoogleSheet(restaurantId, {
      _id: bill._id,
      tableNumber: bill.tableNumber,
      customerName: bill.customerName,
      customerPhone: bill.customerPhone,
      subtotal: bill.subtotal,
      tax: bill.tax,
      serviceCharge: bill.serviceCharge,
      discountAmount: bill.discountAmount,
      tipAmount: bill.tipAmount || 0,
      total: bill.total,
      paymentMethod: bill.paymentMethod,
      paidAt: bill.paidAt,
      paidByName: bill.paidByName,
    })

    return res.status(200).json({
      success: true,
      message: `Bill ${bill.billNumber} marked Paid via ${method.toUpperCase()}`,
      bill: serializeBill(bill),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/bills/:id
 * @desc    Delete an unpaid manual bill draft
 * @access  Owner, Manager
 */
export const deleteBill = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid bill ID' })
    }
    const deleted = await Bill.findOneAndDelete({
      _id: id,
      restaurantId,
      paymentStatus: { $ne: 'paid' },
    })
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Only unpaid bills can be deleted.',
      })
    }
    return res.status(200).json({ success: true, message: 'Unpaid bill deleted' })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/bills/upi-qr?amount=221.49&note=Table+1
 * @desc    Generate a dynamic UPI QR code PNG data URL for the exact bill amount
 * @access  Owner, Manager, Reception
 */
export const getUpiQr = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const amount = Number(req.query.amount)
    const note = String(req.query.note || 'Cafe Bill').trim().slice(0, 60)

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Bill amount must be greater than ₹0.',
      })
    }

    const restaurant = await Restaurant.findById(restaurantId).select('name settings.upiId').lean()
    const upiId = String(restaurant?.settings?.upiId || '').trim()
    if (!upiId) {
      return res.status(400).json({
        success: false,
        code: 'UPI_NOT_CONFIGURED',
        message: 'Please add your Cafe UPI ID in Settings → Billing & Payments first.',
      })
    }

    const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      restaurant?.name || 'Cafe'
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`

    const qrDataUrl = await QRCode.toDataURL(upiLink, {
      width: 320,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })

    return res.status(200).json({
      success: true,
      upiId,
      cafeName: restaurant?.name || 'Cafe',
      amount: Number(amount.toFixed(2)),
      upiLink,
      qrDataUrl,
    })
  } catch (error) {
    next(error)
  }
}
