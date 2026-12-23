import crypto from 'crypto'
import mongoose from 'mongoose'
import { Restaurant } from '../models/Restaurant.js'
import { Table } from '../models/Table.js'
import { MenuItem } from '../models/MenuItem.js'
import { TableSession } from '../models/TableSession.js'
import { Order } from '../models/Order.js'
import { Customer, pickAvatarColor, parseBirthdayInput } from '../models/Customer.js'
import { getNextSequence } from '../models/Counter.js'
import { getIO } from '../config/socket.js'
import { recalculateSessionTotals } from '../utils/orderCalculations.js'
import { safeTokenCompare } from '../utils/qrHelper.js'
import { checkQrFailureLimit, recordQrFailure } from '../middleware/rateLimiter.js'
import { syncOrderToGoogleSheet } from '../utils/googleSheetsService.js'
import { haversineDistanceMeters, isValidCoordinate } from '../utils/geo.js'

// Format order response for public customer view (never leak internal ids)
const formatPublicOrder = (order, restaurant = null) => {
  const taxPercent = restaurant?.settings?.taxPercent || 0
  const serviceChargePercent = restaurant?.settings?.serviceChargePercent || 0

  let subtotalPaise = 0
  const formattedItems = (order.items || []).map((item) => {
    const basePaise = Math.round(item.price * 100)
    const sizePaise = item.selectedSize?.price ? Math.round(item.selectedSize.price * 100) : 0
    const extrasPaise = (item.extras || []).reduce(
      (sum, ex) => sum + Math.round(ex.price * 100),
      0
    )
    const dealsPaise = (item.selectedDeals || []).reduce(
      (sum, dl) => sum + Math.round(dl.price * 100),
      0
    )
    subtotalPaise += (basePaise + sizePaise + extrasPaise + dealsPaise) * item.quantity

    return {
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      spiceLevel: item.spiceLevel || '',
      selectedSize: item.selectedSize?.name ? item.selectedSize : null,
      extras: item.extras || [],
      selectedDeals: item.selectedDeals || [],
      allergyNote: item.allergyNote || '',
      notes: item.notes || '',
    }
  })

  const taxPaise = Math.round((subtotalPaise * taxPercent) / 100)
  const serviceChargePaise = Math.round((subtotalPaise * serviceChargePercent) / 100)
  const totalPaise = subtotalPaise + taxPaise + serviceChargePaise

  return {
    orderNumber: order.orderNumber,
    tableNumber: order.tableNumber,
    status: order.status,
    items: formattedItems,
    subtotal: Number((subtotalPaise / 100).toFixed(2)),
    tax: Number((taxPaise / 100).toFixed(2)),
    serviceCharge: Number((serviceChargePaise / 100).toFixed(2)),
    total: Number((totalPaise / 100).toFixed(2)),
    isReorder: Boolean(order.isReorder),
  }
}

/**
 * @route   POST /api/public/:slug/orders
 * @desc    Place a customer table order (public, recalculates all prices on server)
 * @access  Public
 */
export const createPublicOrder = async (req, res, next) => {
  try {
    const { slug } = req.params
    const {
      tableNumber,
      idempotencyKey,
      items,
      note,
      customerName,
      customerPhone,
      customerBirthday,
      sessionToken: clientSessionToken,
      qrToken,
      customerLocation,
    } = req.body

    // Check failed QR attempt rate limit (max 20 per 10 minutes per IP)
    if (checkQrFailureLimit(req.ip)) {
      return res.status(429).json({
        success: false,
        message: 'Too many invalid QR attempts. Please wait 10 minutes.',
      })
    }

    // 1. Basic validation
    if (!slug || !slug.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant slug is required' })
    }

    if (!tableNumber || typeof tableNumber !== 'string' || !tableNumber.trim()) {
      return res.status(400).json({ success: false, message: 'Table number is required' })
    }

    if (!idempotencyKey || typeof idempotencyKey !== 'string' || !idempotencyKey.trim()) {
      return res.status(400).json({ success: false, message: 'Idempotency key is required' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Order must contain at least one item' })
    }

    if (items.length > 30) {
      return res.status(400).json({ success: false, message: 'Order cannot contain more than 30 items' })
    }

    // Optional phone validation (strip spaces, hyphens, or leading +91)
    let normalizedPhone = typeof customerPhone === 'string' ? customerPhone.replace(/[\s\-()]/g, '') : ''
    if (normalizedPhone.startsWith('+91') && normalizedPhone.length === 13) {
      normalizedPhone = normalizedPhone.slice(3)
    } else if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) {
      normalizedPhone = normalizedPhone.slice(2)
    } else if (normalizedPhone.startsWith('0') && normalizedPhone.length === 11) {
      normalizedPhone = normalizedPhone.slice(1)
    }
    const trimmedPhone = normalizedPhone
    if (trimmedPhone && !/^[6-9][0-9]{9}$/.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number. Must be a valid 10-digit Indian mobile number starting with 6-9.',
      })
    }

    const trimmedName = typeof customerName === 'string' ? customerName.trim().slice(0, 60) : ''
    const trimmedNote = typeof note === 'string' ? note.trim().slice(0, 300) : ''
    const normalizedTableNumber = tableNumber.trim()

    // 2. Load restaurant
    const restaurant = await Restaurant.findOne({
      slug: slug.toLowerCase().trim(),
      isActive: true,
    })

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found or is currently inactive',
      })
    }

    // 3. Load and validate table with QR token verification
    const table = await Table.findOne({
      restaurantId: restaurant._id,
      number: normalizedTableNumber,
      isActive: true,
    }).select('+qrToken')

    if (
      !table ||
      !qrToken ||
      !table.qrToken ||
      !safeTokenCompare(String(qrToken).trim(), table.qrToken)
    ) {
      recordQrFailure(req.ip)
      return res.status(403).json({
        success: false,
        message: 'Please scan the QR code on your table',
      })
    }

    // 3b. Geofence check (100–150m radius) when enabled by the cafe owner
    const geoEnabled = Boolean(
      restaurant.settings?.geofenceEnabled &&
      isValidCoordinate(restaurant.settings?.latitude, restaurant.settings?.longitude)
    )
    if (geoEnabled) {
      const cLat = Number(customerLocation?.lat)
      const cLng = Number(customerLocation?.lng)
      if (!customerLocation || !isValidCoordinate(cLat, cLng)) {
        return res.status(403).json({
          success: false,
          code: 'LOCATION_REQUIRED',
          message:
            'Please allow location access to confirm you are inside the cafe before placing an order.',
        })
      }
      const allowedRadius = Number(restaurant.settings?.allowedRadiusMeters) || 150
      const distanceMeters = haversineDistanceMeters(
        restaurant.settings.latitude,
        restaurant.settings.longitude,
        cLat,
        cLng
      )
      if (distanceMeters > allowedRadius) {
        return res.status(403).json({
          success: false,
          code: 'OUT_OF_RANGE',
          distanceMeters: Math.round(distanceMeters),
          allowedRadiusMeters: allowedRadius,
          message: `You are ${Math.round(distanceMeters)}m away. Orders can only be placed within ${allowedRadius}m of ${restaurant.name}.`,
        })
      }
    }

    // 4. Idempotency Check: if identical idempotencyKey was already submitted for this restaurant
    const existingOrder = await Order.findOne({
      restaurantId: restaurant._id,
      idempotencyKey: idempotencyKey.trim(),
    })

    if (existingOrder) {
      const existingSession = await TableSession.findById(existingOrder.sessionId)
      return res.status(200).json({
        success: true,
        order: formatPublicOrder(existingOrder, restaurant),
        sessionToken: existingSession?.sessionToken || null,
        idempotent: true,
      })
    }

    // 5. Load all menu items from database scoped to this restaurant
    const itemIds = []
    for (const it of items) {
      if (!it.menuItemId || !mongoose.Types.ObjectId.isValid(it.menuItemId)) {
        return res.status(400).json({ success: false, message: 'Invalid menuItemId in order items' })
      }
      itemIds.push(new mongoose.Types.ObjectId(it.menuItemId))
    }

    const dbItems = await MenuItem.find({
      restaurantId: restaurant._id,
      _id: { $in: itemIds },
    })

    const dbItemMap = new Map(dbItems.map((it) => [it._id.toString(), it]))

    // Check if any requested item does not exist
    for (const it of items) {
      if (!dbItemMap.has(it.menuItemId.toString())) {
        return res.status(400).json({
          success: false,
          message: 'One or more items in the order do not exist on this restaurant menu.',
        })
      }
    }

    // Check item live availability: if any item is not available, return 409
    const unavailableItems = []
    for (const it of items) {
      const dbItem = dbItemMap.get(it.menuItemId.toString())
      if (dbItem.isAvailable === false) {
        if (!unavailableItems.some((u) => u.menuItemId === dbItem._id.toString())) {
          unavailableItems.push({
            menuItemId: dbItem._id.toString(),
            name: dbItem.name,
          })
        }
      }
    }

    if (unavailableItems.length > 0) {
      return res.status(409).json({
        success: false,
        code: 'ITEMS_UNAVAILABLE',
        unavailable: unavailableItems,
        message: 'Some items in your order are currently unavailable. Please review your cart.',
      })
    }

    // 6. Validate item details and recalculate prices on the server (ignore client prices)
    let subtotalPaise = 0
    const validatedOrderItems = []

    for (const clientItem of items) {
      const dbItem = dbItemMap.get(clientItem.menuItemId.toString())

      // Quantity must be integer between 1 and 20
      const qty = parseInt(clientItem.quantity, 10)
      if (isNaN(qty) || qty < 1 || qty > 20) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for '${dbItem.name}'. Must be an integer between 1 and 20.`,
        })
      }

      // Spice level validation
      let chosenSpice = ''
      if (dbItem.hasSpiceLevel) {
        if (clientItem.spiceLevel) {
          const spiceMatch = (dbItem.spiceLevels || []).find(
            (s) => s.toLowerCase() === String(clientItem.spiceLevel).toLowerCase()
          )
          if (!spiceMatch) {
            return res.status(400).json({
              success: false,
              message: `Invalid spice level '${clientItem.spiceLevel}' for '${dbItem.name}'. Options: ${(dbItem.spiceLevels || []).join(', ')}`,
            })
          }
          chosenSpice = spiceMatch
        } else {
          chosenSpice = (dbItem.spiceLevels && dbItem.spiceLevels[0]) || 'medium'
        }
      }

      // Extras validation (price is strictly taken from database)
      const matchedExtras = []
      if (Array.isArray(clientItem.extras) && clientItem.extras.length > 0) {
        const dbExtrasMap = new Map(
          (dbItem.extras || []).map((ex) => [ex.name.toLowerCase().trim(), ex])
        )

        for (const extraName of clientItem.extras) {
          if (typeof extraName !== 'string' || !extraName.trim()) continue
          const dbExtra = dbExtrasMap.get(extraName.toLowerCase().trim())
          if (!dbExtra) {
            return res.status(400).json({
              success: false,
              message: `Invalid customization option '${extraName}' for item '${dbItem.name}'`,
            })
          }
          matchedExtras.push({
            name: dbExtra.name,
            price: dbExtra.price, // Database price
          })
        }
      }

      // Size selection validation (price taken from database)
      let matchedSize = null
      if (Array.isArray(dbItem.sizes) && dbItem.sizes.length > 0) {
        if (clientItem.selectedSize) {
          const sizeName = typeof clientItem.selectedSize === 'string'
            ? clientItem.selectedSize
            : clientItem.selectedSize?.name
          const dbSize = dbItem.sizes.find(
            (s) => s.name.toLowerCase().trim() === String(sizeName || '').toLowerCase().trim()
          )
          if (!dbSize) {
            return res.status(400).json({
              success: false,
              message: `Invalid size '${sizeName}' for item '${dbItem.name}'`,
            })
          }
          matchedSize = { name: dbSize.name, price: dbSize.price }
        } else {
          matchedSize = { name: dbItem.sizes[0].name, price: dbItem.sizes[0].price }
        }
      }

      // Deals / Combos validation (price taken strictly from database)
      const matchedDeals = []
      if (Array.isArray(clientItem.selectedDeals) && clientItem.selectedDeals.length > 0) {
        const dbDealsMap = new Map(
          (dbItem.deals || []).map((dl) => [dl.title.toLowerCase().trim(), dl])
        )
        for (const dealTitle of clientItem.selectedDeals) {
          const rawTitle = typeof dealTitle === 'string' ? dealTitle : dealTitle?.title
          if (!rawTitle || !String(rawTitle).trim()) continue
          const dbDeal = dbDealsMap.get(String(rawTitle).toLowerCase().trim())
          if (!dbDeal) {
            return res.status(400).json({
              success: false,
              message: `Invalid deal option '${rawTitle}' for item '${dbItem.name}'`,
            })
          }
          matchedDeals.push({ title: dbDeal.title, price: dbDeal.price })
        }
      }

      const itemAllergyNote =
        (dbItem.allowAllergyNote || (dbItem.allergens && dbItem.allergens.length > 0)) &&
        typeof clientItem.allergyNote === 'string'
          ? clientItem.allergyNote.slice(0, 160).trim()
          : ''

      const itemNotes = typeof clientItem.notes === 'string' ? clientItem.notes.slice(0, 200).trim() : ''

      // Line item calculation in integer paise
      const basePricePaise = Math.round(dbItem.price * 100)
      const sizePaise = matchedSize ? Math.round(matchedSize.price * 100) : 0
      const extrasPaise = matchedExtras.reduce(
        (sum, ex) => sum + Math.round(ex.price * 100),
        0
      )
      const dealsPaise = matchedDeals.reduce(
        (sum, dl) => sum + Math.round(dl.price * 100),
        0
      )
      const lineTotalPaise = (basePricePaise + sizePaise + extrasPaise + dealsPaise) * qty
      subtotalPaise += lineTotalPaise

      validatedOrderItems.push({
        menuItemId: dbItem._id,
        name: dbItem.name,
        price: dbItem.price,
        quantity: qty,
        spiceLevel: chosenSpice,
        selectedSize: matchedSize || { name: '', price: 0 },
        extras: matchedExtras,
        selectedDeals: matchedDeals,
        allergyNote: itemAllergyNote,
        notes: itemNotes,
      })
    }

    // 7. Calculate tax and service charge in paise
    const taxPercent = restaurant.settings?.taxPercent || 0
    const serviceChargePercent = restaurant.settings?.serviceChargePercent || 0
    const taxPaise = Math.round((subtotalPaise * taxPercent) / 100)
    const serviceChargePaise = Math.round((subtotalPaise * serviceChargePercent) / 100)
    const totalPaise = subtotalPaise + taxPaise + serviceChargePaise

    // 8. Session Management
    const FOUR_HOURS_MS = 4 * 60 * 60 * 1000
    let session = await TableSession.findOne({
      restaurantId: restaurant._id,
      tableNumber: table.number,
      status: 'open',
    })

    if (session) {
      const lastActive = session.lastActivityAt
        ? new Date(session.lastActivityAt).getTime()
        : new Date(session.updatedAt).getTime()

      if (Date.now() - lastActive > FOUR_HOURS_MS) {
        session.status = 'closed'
        await session.save()
        session = null
      }
    }

    let sessionToken = session?.sessionToken
    if (!session) {
      sessionToken = crypto.randomBytes(24).toString('hex')
      session = await TableSession.create({
        restaurantId: restaurant._id,
        tableId: table._id,
        tableNumber: table.number,
        status: 'open',
        sessionToken,
        lastActivityAt: new Date(),
        customerName: trimmedName,
        customerPhone: trimmedPhone,
      })
    } else {
      if (trimmedName && !session.customerName) session.customerName = trimmedName
      if (trimmedPhone && !session.customerPhone) session.customerPhone = trimmedPhone
      session.lastActivityAt = new Date()
      await session.save()
    }

    // 9. Determine isReorder (true if session already has non-cancelled orders)
    const nonCancelledOrdersCount = await Order.countDocuments({
      sessionId: session._id,
      status: { $ne: 'cancelled' },
    })
    const isReorder = nonCancelledOrdersCount > 0

    // 10. Atomic Sequential Order Number per dining session (starts at 1 for every new session; resets to 1 after payment closes the session)
    const orderNumber = await getNextSequence(restaurant._id, `orderNumber:${session._id}`)

    // 11. Create Order
    const order = await Order.create({
      restaurantId: restaurant._id,
      sessionId: session._id,
      tableId: table._id,
      tableNumber: table.number,
      orderNumber,
      idempotencyKey: idempotencyKey.trim(),
      items: validatedOrderItems,
      note: trimmedNote,
      status: 'placed',
      isReorder,
    })

    // 11b. Apply optional couponCode to session if valid
    const rawCouponCode = String(req.body?.couponCode || '').trim().toUpperCase()
    if (rawCouponCode) {
      const validCoupon = (restaurant.settings?.coupons || []).find(
        (c) => c.isActive !== false && c.code === rawCouponCode
      )
      if (validCoupon) {
        session.couponCode = validCoupon.code
        await session.save()
      }
    }

    // 12. Recalculate TableSession totals from non-cancelled orders
    await recalculateSessionTotals(session._id)

    // 12b. Upsert repeat Customer profile when guest phone is available
    const guestPhone = trimmedPhone || session.customerPhone || ''
    const guestName = trimmedName || session.customerName || 'Guest'
    const parsedBirthday = parseBirthdayInput(customerBirthday)
    if (guestPhone) {
      try {
        const existingCustomer = await Customer.findOne({
          restaurantId: restaurant._id,
          phone: guestPhone,
        })
        if (!existingCustomer) {
          await Customer.create({
            restaurantId: restaurant._id,
            phone: guestPhone,
            name: guestName || 'Guest',
            avatarColor: pickAvatarColor(guestPhone + guestName),
            visitCount: 1,
            totalOrders: 1,
            totalSpentPaise: totalPaise,
            firstVisitAt: new Date(),
            lastVisitAt: new Date(),
            lastTableNumber: table.number,
            lastSessionId: session._id,
            ...(parsedBirthday || {}),
          })
        } else {
          const isNewVisit =
            !existingCustomer.lastSessionId ||
            existingCustomer.lastSessionId.toString() !== session._id.toString()
          if (trimmedName) {
            existingCustomer.name = trimmedName
          } else if (guestName && existingCustomer.name === 'Guest') {
            existingCustomer.name = guestName
          }
          if (isNewVisit) {
            existingCustomer.visitCount = (existingCustomer.visitCount || 0) + 1
          }
          existingCustomer.totalOrders = (existingCustomer.totalOrders || 0) + 1
          existingCustomer.totalSpentPaise = (existingCustomer.totalSpentPaise || 0) + totalPaise
          existingCustomer.lastVisitAt = new Date()
          existingCustomer.lastTableNumber = table.number
          existingCustomer.lastSessionId = session._id
          if (parsedBirthday) {
            existingCustomer.birthDate = parsedBirthday.birthDate
            existingCustomer.birthMonth = parsedBirthday.birthMonth
            existingCustomer.birthDay = parsedBirthday.birthDay
          }
          await existingCustomer.save()
        }
      } catch (custErr) {
        console.warn('Customer profile upsert skipped:', custErr.message)
      }
    }

    // 13. Emit Socket.io event to restaurant room (never include phone numbers)
    const io = getIO()
    if (io) {
      io.to(`restaurant:${restaurant._id.toString()}`).emit('order:new', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        itemCount: order.items.reduce((sum, it) => sum + it.quantity, 0),
        isReorder: order.isReorder,
      })
      if (guestPhone) {
        io.to(`restaurant:${restaurant._id.toString()}`).emit('guest:updated', {
          tableNumber: table.number,
        })
      }
    }

    // 13b. Non-blocking Google Sheets auto-sync
    void syncOrderToGoogleSheet(restaurant, order, session)

    // 14. Return public response
    return res.status(201).json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        status: order.status,
        items: order.items.map((it) => ({
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          spiceLevel: it.spiceLevel,
          selectedSize: it.selectedSize?.name ? it.selectedSize : null,
          extras: it.extras,
          selectedDeals: it.selectedDeals || [],
          allergyNote: it.allergyNote || '',
          notes: it.notes,
        })),
        subtotal: Number((subtotalPaise / 100).toFixed(2)),
        tax: Number((taxPaise / 100).toFixed(2)),
        serviceCharge: Number((serviceChargePaise / 100).toFixed(2)),
        total: Number((totalPaise / 100).toFixed(2)),
        isReorder: order.isReorder,
      },
      sessionToken: session.sessionToken,
    })
  } catch (error) {
    // Handle duplicate key error gracefully if race condition occurs
    if (error.code === 11000 && error.keyPattern?.idempotencyKey) {
      try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug?.toLowerCase().trim() })
        if (restaurant) {
          const existing = await Order.findOne({
            restaurantId: restaurant._id,
            idempotencyKey: req.body?.idempotencyKey?.trim(),
          })
          if (existing) {
            const session = await TableSession.findById(existing.sessionId)
            return res.status(200).json({
              success: true,
              order: formatPublicOrder(existing, restaurant),
              sessionToken: session?.sessionToken || null,
              idempotent: true,
            })
          }
        }
      } catch (innerErr) {
        return next(innerErr)
      }
    }
    next(error)
  }
}

/**
 * @route   GET /api/public/:slug/orders/status?table=<n>&token=<sessionToken>
 * @desc    Get status of orders in the current table visit
 * @access  Public (Rate limited)
 */
export const getPublicOrderStatus = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { table, token } = req.query

    if (!slug || !slug.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant slug is required' })
    }

    if (!table || !token) {
      return res.status(400).json({
        success: false,
        message: 'Table number and session token are required',
      })
    }

    const restaurant = await Restaurant.findOne({
      slug: slug.toLowerCase().trim(),
      isActive: true,
    })

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const session = await TableSession.findOne({
      restaurantId: restaurant._id,
      tableNumber: table.trim(),
      sessionToken: token.trim(),
      status: 'open',
    })

    if (!session) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired session token for this table',
      })
    }

    const orders = await Order.find({
      sessionId: session._id,
      status: { $ne: 'cancelled' },
    }).sort({ createdAt: 1 })

    return res.status(200).json({
      success: true,
      session: {
        status: session.status,
        subtotal: session.subtotal,
        tax: session.tax,
        serviceCharge: session.serviceCharge,
        discountAmount: session.discountAmount || 0,
        couponCode: session.couponCode || '',
        total: session.total,
        tipAmount: session.tipAmount || 0,
      },
      orders: orders.map((o) => {
        const orderSubtotal = o.items.reduce((sum, it) => {
          const extrasSum = (it.extras || []).reduce((s, ex) => s + (ex.price || 0), 0)
          return sum + (it.price + extrasSum) * it.quantity
        }, 0)
        return {
          orderNumber: o.orderNumber,
          status: o.status,
          total: Number(orderSubtotal.toFixed(2)),
          items: o.items.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            price: it.price,
          })),
          createdAt: o.createdAt,
        }
      }),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/orders?status=&active=true&since=
 * @desc    Get restaurant orders (staff / management)
 * @access  Private (Staff / Reception / Manager / Owner)
 */
export const getStaffOrders = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const role = req.user.role

    const filter = { restaurantId }

    // Role-based visibility:
    // "the 'staff' role sees only orders with status 'with_staff' or 'ready'"
    if (role === 'staff') {
      filter.status = { $in: ['with_staff', 'ready'] }
    } else {
      // Owner, Manager, Reception
      if (req.query.status) {
        filter.status = req.query.status
      } else if (req.query.active === 'true') {
        filter.status = { $in: ['placed', 'with_staff', 'ready'] }
      }
    }

    if (req.query.since) {
      const sinceDate = new Date(req.query.since)
      if (!isNaN(sinceDate.getTime())) {
        filter.createdAt = { $gt: sinceDate }
      }
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/orders/:id/status
 * @desc    Update order status
 * @access  Private (Owner, Manager, Reception, Staff with role-based limits)
 */
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status: targetStatus, reason } = req.body
    const userRole = req.user.role
    const restaurantId = req.user.restaurantId

    const allowedStatuses = ['placed', 'with_staff', 'ready', 'served', 'cancelled']
    if (!targetStatus || !allowedStatuses.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}`,
      })
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' })
    }

    // Always filter by both order _id AND restaurantId (tenant isolation)
    const order = await Order.findOne({
      _id: id,
      restaurantId,
    })

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      })
    }

    const currentStatus = order.status

    if (currentStatus === targetStatus) {
      return res.status(200).json({ success: true, order })
    }

    // 1. Cancellation rules
    if (targetStatus === 'cancelled') {
      // "Cancelling is allowed only from 'placed' or 'with_staff' and only for owner, manager and reception."
      if (userRole === 'staff') {
        return res.status(403).json({
          success: false,
          message: 'Staff role is not authorized to cancel orders',
        })
      }

      if (currentStatus !== 'placed' && currentStatus !== 'with_staff') {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel an order that is already '${currentStatus}'`,
        })
      }
    } else {
      // 2. Forward transition rules: placed -> with_staff -> ready -> served
      const validTransitions = {
        placed: ['with_staff'],
        with_staff: ['ready'],
        ready: ['served'],
        served: [],
        cancelled: [],
      }

      if (!validTransitions[currentStatus]?.includes(targetStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${currentStatus}' to '${targetStatus}'. Allowed: ${(validTransitions[currentStatus] || []).join(', ') || 'none'}`,
        })
      }

      // 3. Staff role permissions:
      // "the 'staff' role can only do with_staff -> ready and ready -> served."
      if (userRole === 'staff') {
        const staffAllowed =
          (currentStatus === 'with_staff' && targetStatus === 'ready') ||
          (currentStatus === 'ready' && targetStatus === 'served')

        if (!staffAllowed) {
          return res.status(403).json({
            success: false,
            message: 'Staff role can only transition orders from with_staff to ready, or ready to served',
          })
        }
      }
    }

    // Apply status update
    order.status = targetStatus
    if (targetStatus === 'cancelled' && typeof reason === 'string') {
      order.cancelReason = reason.slice(0, 200).trim()
    }

    await order.save()

    // Recompute session totals (cancelled order is excluded from total)
    await recalculateSessionTotals(order.sessionId)

    // Non-blocking Google Sheets status sync
    void TableSession.findById(order.sessionId)
      .select('customerName customerPhone tableNumber')
      .lean()
      .then((sess) => syncOrderToGoogleSheet(restaurantId, order, sess))
      .catch(() => {})

    // Emit Socket.io update to restaurant staff room and customer session room
    const io = getIO()
    if (io) {
      const payload = {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        status: order.status,
      }
      io.to(`restaurant:${restaurantId.toString()}`).emit('order:updated', payload)
      if (order.sessionId) {
        io.to(`session:${order.sessionId.toString()}`).emit('order:updated', payload)
      }
    }

    return res.status(200).json({
      success: true,
      order,
    })
  } catch (error) {
    next(error)
  }
}
