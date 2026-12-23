import { Restaurant } from '../models/Restaurant.js'
import { Table } from '../models/Table.js'
import { TableSession } from '../models/TableSession.js'
import { ServiceRequest } from '../models/ServiceRequest.js'
import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'
import { getMenuCache, setMenuCache } from '../utils/menuCache.js'
import { safeTokenCompare } from '../utils/qrHelper.js'
import { getIO } from '../config/socket.js'
import { Order } from '../models/Order.js'
import { buildReceiptHtml, sendEmail } from '../utils/emailService.js'

/**
 * @route   GET /api/public/:slug/menu?table=<number>
 * @desc    Get public digital menu for customer QR landing page
 * @access  Public (Rate limited: 120 req / 5 min)
 */
export const getPublicMenu = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { table: tableNumber } = req.query

    if (!slug || !slug.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant slug is required' })
    }

    const normalizedSlug = slug.toLowerCase().trim()

    // 1. Check in-memory menu cache for this restaurant slug
    let menuData = getMenuCache(normalizedSlug)

    if (!menuData) {
      // 2. Fetch active restaurant from database
      const restaurant = await Restaurant.findOne({
        slug: normalizedSlug,
        isActive: true,
      })

      if (!restaurant) {
        return res.status(404).json({
          success: false,
          message: 'Sorry, this restaurant was not found or is currently unavailable.',
        })
      }

      // 3. Fetch active categories for this restaurant
      const categories = await Category.find({
        restaurantId: restaurant._id,
        isActive: true,
      }).sort({ sortOrder: 1, name: 1 })

      // 4. Fetch all menu items for these active categories
      // Note: unavailable items MUST STILL be returned with isAvailable: false
      const categoryIds = categories.map(c => c._id)
      const menuItems = await MenuItem.find({
        restaurantId: restaurant._id,
        categoryId: { $in: categoryIds },
      }).sort({ sortOrder: 1, name: 1 })

      // Group items under each category
      const itemsByCategory = {}
      menuItems.forEach(item => {
        const catId = item.categoryId.toString()
        if (!itemsByCategory[catId]) {
          itemsByCategory[catId] = []
        }
        let resolvedImage = null
        if (item.image && item.image.url) {
          resolvedImage = {
            url: item.image.url,
            thumbUrl: item.image.thumbUrl || item.image.url,
          }
        } else if (item.imageUrl && item.imageUrl.trim()) {
          resolvedImage = {
            url: item.imageUrl.trim(),
            thumbUrl: item.imageUrl.trim(),
          }
        }

        itemsByCategory[catId].push({
          id: item._id,
          name: item.name,
          nameHi: item.nameHi || '',
          description: item.description || '',
          price: item.price,
          isVeg: item.isVeg,
          imageUrl: item.imageUrl || '',
          image: resolvedImage,
          isAvailable: item.isAvailable, // can be false (greyed out)
          hasSpiceLevel: item.hasSpiceLevel,
          spiceLevels: item.spiceLevels,
          sizes: item.sizes || [],
          allergens: item.allergens || [],
          allowAllergyNote: Boolean(item.allowAllergyNote),
          extras: item.extras || [],
          deals: item.deals || [],
          sortOrder: item.sortOrder,
        })
      })

      const formattedCategories = categories.map(cat => ({
        id: cat._id,
        name: cat.name,
        nameHi: cat.nameHi || '',
        sortOrder: cat.sortOrder,
        items: itemsByCategory[cat._id.toString()] || [],
      }))

      // Prepare clean public response object
      // (Never leak internal fields like restaurantId, user data, plan status, etc.)
      menuData = {
        restaurantId: restaurant._id.toString(),
        restaurant: {
          name: restaurant.name,
          slug: restaurant.slug,
          logoUrl: restaurant.logoUrl || '',
          phone: restaurant.phone || '',
          email: restaurant.email || '',
          whatsappNumber: restaurant.whatsappNumber || '',
          city: restaurant.city || '',
          address: restaurant.address || '',
          currency: restaurant.settings?.currency || 'INR',
          taxPercent: restaurant.settings?.taxPercent || 0,
          serviceChargePercent: restaurant.settings?.serviceChargePercent || 0,
          wifiName: restaurant.settings?.wifiName || '',
          wifiPassword: restaurant.settings?.wifiPassword || '',
          googleReviewUrl: restaurant.settings?.googleReviewUrl || '',
          upiId: restaurant.settings?.upiId || '',
          bankDetails: restaurant.settings?.bankDetails || '',
          brandColor: restaurant.settings?.brandColor || '#f97316',
          themeMode: restaurant.settings?.themeMode || 'light',
          banners: [0, 1, 2].map((i) => String(restaurant.settings?.banners?.[i] || '').trim()),
          coupons: (restaurant.settings?.coupons || [])
            .filter((c) => c.isActive !== false)
            .map((c) => ({
              code: c.code,
              type: c.type || 'percent',
              value: c.value,
              minOrder: c.minOrder || 0,
            })),
          paymentModes: {
            upi: restaurant.settings?.paymentModes?.upi !== false,
            card: restaurant.settings?.paymentModes?.card !== false,
            cash: restaurant.settings?.paymentModes?.cash !== false,
            bankTransfer: restaurant.settings?.paymentModes?.bankTransfer !== false,
          },
          geofenceEnabled: Boolean(
            restaurant.settings?.geofenceEnabled &&
            restaurant.settings?.latitude !== null &&
            restaurant.settings?.longitude !== null
          ),
          allowedRadiusMeters: restaurant.settings?.allowedRadiusMeters ?? 150,
        },
        categories: formattedCategories,
      }

      // Store in 10-second TTL cache
      setMenuCache(normalizedSlug, menuData, restaurant._id)
    }

    // 5. Dynamic table validation if table query parameter is provided
    let tableInfo = null
    if (tableNumber && tableNumber.toString().trim()) {
      const trimmedTableNumber = tableNumber.toString().trim()
      const table = await Table.findOne({
        restaurantId: menuData.restaurantId,
        number: trimmedTableNumber,
      }).select('+qrToken')

      const kParam = req.query.k ? String(req.query.k).trim() : null
      const canOrder = Boolean(
        table &&
        table.isActive &&
        kParam &&
        table.qrToken &&
        safeTokenCompare(kParam, table.qrToken)
      )

      tableInfo = {
        number: trimmedTableNumber,
        label: table ? table.label : `Table ${trimmedTableNumber}`,
        valid: Boolean(table && table.isActive),
        canOrder,
      }
    }

    return res.status(200).json({
      success: true,
      restaurant: menuData.restaurant,
      table: tableInfo,
      categories: menuData.categories,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/public/:slug/waiter-request
 * @desc    Notify restaurant staff that a table requested a waiter
 * @access  Public (Rate limited)
 */
export const requestWaiter = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { tableNumber, note } = req.body || {}

    if (!slug || !slug.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant slug is required' })
    }
    if (!tableNumber || !String(tableNumber).trim()) {
      return res.status(400).json({ success: false, message: 'Table number is required' })
    }

    const restaurant = await Restaurant.findOne({
      slug: slug.toLowerCase().trim(),
      isActive: true,
    })
      .select('_id name')
      .lean()

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const table = await Table.findOne({
      restaurantId: restaurant._id,
      number: String(tableNumber).trim(),
      isActive: true,
    })
      .select('number label')
      .lean()

    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found or inactive' })
    }

    const serviceReq = await ServiceRequest.create({
      restaurantId: restaurant._id,
      tableNumber: table.number,
      tableLabel: table.label || `Table ${table.number}`,
      type: 'waiter_call',
      message:
        typeof note === 'string' && note.trim()
          ? note.trim().slice(0, 160)
          : 'Customer requested a waiter',
      status: 'pending',
    })

    const io = getIO()
    if (io) {
      io.to(`restaurant:${restaurant._id.toString()}`).emit('waiter:called', {
        requestId: serviceReq._id.toString(),
        tableNumber: serviceReq.tableNumber,
        tableLabel: serviceReq.tableLabel,
        type: serviceReq.type,
        message: serviceReq.message,
        status: serviceReq.status,
        requestedAt: serviceReq.createdAt.toISOString(),
      })
    }

    return res.status(200).json({
      success: true,
      requestId: serviceReq._id.toString(),
      message: `Waiter notified for Table ${table.number}`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/public/:slug/bill-payment-request
 * @desc    Notify restaurant staff that a table requested to pay their bill at the table
 * @access  Public (Rate limited)
 */
export const requestBillPayment = async (req, res, next) => {
  try {
    const { slug } = req.params
    const {
      tableNumber,
      method,
      tipAmount = 0,
      amount = 0,
      splitWays = 1,
      payerName = '',
      customerPhone = '',
      customerEmail = '',
      sessionToken,
    } = req.body || {}

    if (!slug || !slug.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant slug is required' })
    }
    if (!tableNumber || !String(tableNumber).trim()) {
      return res.status(400).json({ success: false, message: 'Table number is required' })
    }

    const allowedMethods = ['upi', 'card', 'cash', 'bank_transfer']
    const normalizedMethod = String(method || '').toLowerCase().trim()
    if (!allowedMethods.includes(normalizedMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Payment method must be one of: upi, card, cash, bank_transfer',
      })
    }

    const parsedTip = Math.max(0, Math.min(50000, Number(tipAmount) || 0))
    const parsedAmount = Math.max(0, Number(amount) || 0)
    const parsedSplit = Math.max(1, Math.min(10, parseInt(splitWays, 10) || 1))
    const safePayer = typeof payerName === 'string' ? payerName.trim().slice(0, 40) : ''

    const restaurant = await Restaurant.findOne({
      slug: slug.toLowerCase().trim(),
      isActive: true,
    })
      .select('_id name')
      .lean()

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const table = await Table.findOne({
      restaurantId: restaurant._id,
      number: String(tableNumber).trim(),
      isActive: true,
    })
      .select('number label')
      .lean()

    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found or inactive' })
    }

    if (sessionToken && typeof sessionToken === 'string') {
      const sessionUpdates = {
        tipAmount: Number(parsedTip.toFixed(2)),
        lastActivityAt: new Date(),
      }
      if (safePayer) sessionUpdates.customerName = safePayer
      const safePhone = String(customerPhone || '').replace(/[\s\-()]/g, '').slice(0, 15)
      if (safePhone) sessionUpdates.customerPhone = safePhone
      const safeEmail = String(customerEmail || '').trim().toLowerCase()
      if (safeEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) {
        sessionUpdates.customerEmail = safeEmail
      }

      await TableSession.findOneAndUpdate(
        {
          restaurantId: restaurant._id,
          tableNumber: table.number,
          sessionToken: sessionToken.trim(),
          status: { $in: ['open', 'billed'] },
        },
        {
          $set: sessionUpdates,
        }
      )
    }

    const billReq = await ServiceRequest.create({
      restaurantId: restaurant._id,
      tableNumber: table.number,
      tableLabel: table.label || `Table ${table.number}`,
      type: 'bill_request',
      message: `Total ₹${Number(parsedAmount.toFixed(2))} • ${normalizedMethod.replace('_', ' ').toUpperCase()}`,
      amount: Number(parsedAmount.toFixed(2)),
      tipAmount: Number(parsedTip.toFixed(2)),
      paymentMethod: normalizedMethod,
      splitWays: parsedSplit,
      payerName: safePayer,
      status: 'pending',
    })

    const io = getIO()
    if (io) {
      io.to(`restaurant:${restaurant._id.toString()}`).emit('bill:payment_requested', {
        requestId: billReq._id.toString(),
        tableNumber: billReq.tableNumber,
        tableLabel: billReq.tableLabel,
        type: billReq.type,
        method: normalizedMethod,
        tipAmount: billReq.tipAmount,
        amount: billReq.amount,
        splitWays: billReq.splitWays,
        payerName: billReq.payerName,
        status: billReq.status,
        requestedAt: billReq.createdAt.toISOString(),
      })
    }

    return res.status(200).json({
      success: true,
      requestId: billReq._id.toString(),
      message: `Payment request sent for Table ${table.number}`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/public/:slug/apply-coupon
 * @desc    Validate and optionally apply a discount coupon to an active customer table session
 * @access  Public (Rate limited)
 */
export const applyPublicCoupon = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { code, subtotal = 0, sessionToken, tableNumber } = req.body || {}

    const normalizedCode = String(code || '').trim().toUpperCase()
    if (!normalizedCode) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' })
    }

    const restaurant = await Restaurant.findOne({
      slug: String(slug || '').toLowerCase().trim(),
      isActive: true,
    })
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const coupon = (restaurant.settings?.coupons || []).find(
      (c) => c.isActive !== false && c.code === normalizedCode
    )
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired coupon code',
      })
    }

    let baseAmount = Math.max(0, Number(subtotal) || 0)
    let updatedSession = null

    if (sessionToken && tableNumber) {
      const session = await TableSession.findOne({
        restaurantId: restaurant._id,
        tableNumber: String(tableNumber).trim(),
        sessionToken: String(sessionToken).trim(),
        status: { $in: ['open', 'billed'] },
      })

      if (session) {
        if ((session.subtotal || 0) < (coupon.minOrder || 0)) {
          return res.status(400).json({
            success: false,
            message: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}`,
          })
        }
        session.couponCode = coupon.code
        await session.save()
        const { recalculateSessionTotals } = await import('../utils/orderCalculations.js')
        const recalc = await recalculateSessionTotals(session._id)
        updatedSession = {
          status: recalc.status,
          subtotal: recalc.subtotal,
          tax: recalc.tax,
          serviceCharge: recalc.serviceCharge,
          discountAmount: recalc.discountAmount,
          couponCode: recalc.couponCode,
          total: recalc.total,
          tipAmount: recalc.tipAmount || 0,
        }
        baseAmount = recalc.subtotal
      }
    }

    if (!updatedSession && baseAmount < (coupon.minOrder || 0)) {
      return res.status(400).json({
        success: false,
        message: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}`,
      })
    }

    const discountAmount = updatedSession
      ? updatedSession.discountAmount
      : coupon.type === 'flat'
      ? Math.min(baseAmount, coupon.value)
      : Number(((baseAmount * Math.min(100, coupon.value)) / 100).toFixed(2))

    return res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minOrder: coupon.minOrder || 0,
      },
      discountAmount,
      session: updatedSession,
      message: `Coupon ${coupon.code} applied!`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/public/:slug/send-receipt
 * @desc    Send a formatted digital bill receipt to the customer's email address
 * @access  Public (Rate limited)
 */
export const sendEmailReceipt = async (req, res, next) => {
  try {
    const { slug } = req.params
    const {
      email,
      tableNumber,
      sessionToken,
      tipAmount = 0,
      paymentMethod = '',
      customerName = '',
      fallbackTotal = 0,
      fallbackOrders = [],
    } = req.body || {}

    const trimmedEmail = String(email || '').trim().toLowerCase()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      })
    }

    const restaurant = await Restaurant.findOne({
      slug: String(slug || '').toLowerCase().trim(),
      isActive: true,
    }).lean()

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    let orders = []
    let subtotal = 0
    let tax = 0
    let serviceCharge = 0
    let discountAmount = 0
    let couponCode = ''
    let tip = Math.max(0, Number(tipAmount) || 0)
    let total = 0
    let guestName = String(customerName || '').trim()

    if (sessionToken && tableNumber) {
      const session = await TableSession.findOne({
        restaurantId: restaurant._id,
        tableNumber: String(tableNumber).trim(),
        sessionToken: String(sessionToken).trim(),
      }).lean()

      if (session) {
        orders = await Order.find({
          sessionId: session._id,
          restaurantId: restaurant._id,
          status: { $ne: 'cancelled' },
        })
          .sort({ createdAt: 1 })
          .lean()
        subtotal = session.subtotal || 0
        tax = session.tax || 0
        serviceCharge = session.serviceCharge || 0
        discountAmount = session.discountAmount || 0
        couponCode = session.couponCode || ''
        tip = Math.max(tip, session.tipAmount || 0)
        total = Number(((session.total || 0) + tip).toFixed(2))
        if (!guestName) guestName = session.customerName || ''
      }
    }

    if (orders.length === 0) {
      orders = Array.isArray(fallbackOrders) ? fallbackOrders : []
      total = Math.max(0, Number(fallbackTotal) || 0)
      subtotal = Number(Math.max(0, total - tip).toFixed(2))
    }

    const html = buildReceiptHtml({
      restaurantName: restaurant.name,
      restaurantAddress: [restaurant.address, restaurant.city].filter(Boolean).join(', '),
      restaurantPhone: restaurant.phone || '',
      tableNumber: String(tableNumber || '1'),
      customerName: guestName,
      orders,
      subtotal,
      tax,
      serviceCharge,
      discountAmount,
      couponCode,
      tipAmount: tip,
      total,
      paymentMethod: String(paymentMethod || ''),
      issuedAt: new Date(),
    })

    const result = await sendEmail({
      to: trimmedEmail,
      subject: `Your Bill Receipt — ${restaurant.name} (Table ${tableNumber || '1'})`,
      html,
    })

    if (!result.sent) {
      return res.status(503).json({
        success: false,
        configured: false,
        message:
          result.reason || 'Email receipt service is not configured yet on the server.',
      })
    }

    return res.status(200).json({
      success: true,
      message: `Receipt sent to ${trimmedEmail}`,
    })
  } catch (error) {
    next(error)
  }
}
