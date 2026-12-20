import mongoose from 'mongoose'
import QRCode from 'qrcode'
import { Table } from '../models/Table.js'
import { Restaurant } from '../models/Restaurant.js'
import { TableSession } from '../models/TableSession.js'
import {
  generateQrToken,
  formatTableQrUrl,
  isUrlSafeForQr,
  checkQrBaseUrlSafety,
  getPublicAppUrl,
} from '../utils/qrHelper.js'

/**
 * @route   POST /api/tables
 * @desc    Create a single table
 * @access  Owner, Manager
 */
export const createTable = async (req, res, next) => {
  try {
    const { number, label, section } = req.body
    const restaurantId = req.user.restaurantId

    if (!number || !number.toString().trim()) {
      return res.status(400).json({ success: false, message: 'Table number is required' })
    }

    const tableNumber = number.toString().trim()

    // Check uniqueness within restaurant
    const existing = await Table.findOne({ restaurantId, number: tableNumber })
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Table number '${tableNumber}' already exists in this restaurant`,
      })
    }

    const restaurant = await Restaurant.findById(restaurantId).select('slug')
    const qrToken = generateQrToken()

    const table = await Table.create({
      restaurantId,
      number: tableNumber,
      label: label ? label.trim() : `Table ${tableNumber}`,
      section: section ? section.trim() : 'hall',
      isActive: true,
      qrToken,
      qrTokenRotatedAt: new Date(),
    })

    return res.status(201).json({
      success: true,
      message: 'Table created successfully',
      table: {
        id: table._id,
        number: table.number,
        label: table.label,
        section: table.section,
        isActive: table.isActive,
        qrToken,
        qrUrl: formatTableQrUrl(restaurant?.slug || 'unknown', table.number, qrToken),
        qrTokenRotatedAt: table.qrTokenRotatedAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/tables/bulk
 * @desc    Create tables numbered from 1 to N (N max 100, skip existing)
 * @access  Owner, Manager
 */
export const createTablesBulk = async (req, res, next) => {
  try {
    const { count, startNumber = 1, section = 'hall' } = req.body
    const restaurantId = req.user.restaurantId

    const numCount = parseInt(count, 10)
    if (isNaN(numCount) || numCount < 1 || numCount > 100) {
      return res.status(400).json({
        success: false,
        message: 'Count must be an integer between 1 and 100',
      })
    }

    const start = Math.max(1, parseInt(startNumber, 10) || 1)
    const end = start + numCount - 1

    // Fetch existing table numbers for this restaurant
    const existingTables = await Table.find({ restaurantId }).select('number')
    const existingSet = new Set(existingTables.map(t => t.number))

    const tablesToInsert = []
    let skippedCount = 0

    const restaurant = await Restaurant.findById(restaurantId).select('slug')

    for (let i = start; i <= end; i++) {
      const numStr = i.toString()
      if (existingSet.has(numStr)) {
        skippedCount++
      } else {
        tablesToInsert.push({
          restaurantId,
          number: numStr,
          label: `Table ${numStr}`,
          section: section.trim(),
          isActive: true,
          qrToken: generateQrToken(),
          qrTokenRotatedAt: new Date(),
        })
      }
    }

    let createdTables = []
    if (tablesToInsert.length > 0) {
      createdTables = await Table.insertMany(tablesToInsert)
    }

    const formattedTables = createdTables.map((t) => ({
      id: t._id,
      number: t.number,
      label: t.label,
      section: t.section,
      isActive: t.isActive,
      qrToken: t.qrToken,
      qrUrl: formatTableQrUrl(restaurant?.slug || 'unknown', t.number, t.qrToken),
      qrTokenRotatedAt: t.qrTokenRotatedAt,
    }))

    return res.status(201).json({
      success: true,
      message: `Bulk table creation completed. Created: ${createdTables.length}, Skipped (already exist): ${skippedCount}`,
      createdCount: createdTables.length,
      skippedCount,
      tables: formattedTables,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/tables
 * @desc    List all tables for the tenant restaurant
 * @access  Owner, Manager
 */
export const getTables = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId

    const restaurant = await Restaurant.findById(restaurantId).select('slug')
    const tables = await Table.find({ restaurantId })
      .select('+qrToken')
      .sort({ number: 1 })
      .collation({ locale: 'en', numericOrdering: true }) // Natural numeric sort for "1", "2", "10"

    const formatted = tables.map((t) => ({
      _id: t._id,
      id: t._id,
      number: t.number,
      label: t.label,
      section: t.section,
      isActive: t.isActive,
      qrToken: t.qrToken,
      qrTokenRotatedAt: t.qrTokenRotatedAt,
      qrUrl: formatTableQrUrl(restaurant?.slug || 'unknown', t.number, t.qrToken || ''),
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }))

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/tables/:id
 * @desc    Update table (whitelist: label, section, isActive)
 * @access  Owner, Manager
 */
export const updateTable = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID' })
    }

    const table = await Table.findOne({ _id: id, restaurantId })
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found in your restaurant' })
    }

    const { label, section, isActive } = req.body

    if (label !== undefined) table.label = label.trim()
    if (section !== undefined) table.section = section.trim()
    if (typeof isActive === 'boolean') table.isActive = isActive

    await table.save()

    return res.status(200).json({
      success: true,
      message: 'Table updated successfully',
      table,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/tables/:id
 * @desc    Delete a table (block deletion if table has open session; suggest deactivating)
 * @access  Owner, Manager
 */
export const deleteTable = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID' })
    }

    const table = await Table.findOne({ _id: id, restaurantId })
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found in your restaurant' })
    }

    // Check for active or billed sessions on this table
    const activeSession = await TableSession.findOne({
      tableId: table._id,
      restaurantId,
      status: { $in: ['open', 'billed'] },
    })

    if (activeSession) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete table with an open customer session. Please deactivate the table instead (PATCH isActive: false).',
      })
    }

    await Table.deleteOne({ _id: table._id, restaurantId })

    return res.status(200).json({
      success: true,
      message: `Table ${table.number} deleted successfully`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/tables/:id/qr
 * @desc    Get QR code for a single table (PNG data URL or raw SVG)
 * @access  Owner, Manager
 */
export const getTableQR = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID' })
    }

    const table = await Table.findOne({ _id: id, restaurantId }).select('+qrToken')
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found in your restaurant' })
    }

    const restaurant = await Restaurant.findById(restaurantId).select('slug name')
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    // Ensure table has qrToken
    if (!table.qrToken) {
      table.qrToken = generateQrToken()
      table.qrTokenRotatedAt = new Date()
      await table.save()
    }

    const targetUrl = formatTableQrUrl(restaurant.slug, table.number, table.qrToken)
    const qrBaseUrlIsSafe = isUrlSafeForQr()

    // Check format requested
    if (req.query.format === 'svg') {
      const svg = await QRCode.toString(targetUrl, {
        type: 'svg',
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      })
      res.setHeader('Content-Type', 'image/svg+xml')
      return res.send(svg)
    }

    // Default: PNG Data URL
    const qrDataUrl = await QRCode.toDataURL(targetUrl, {
      margin: 2,
      width: 400,
      color: { dark: '#000000', light: '#ffffff' },
    })

    const safety = checkQrBaseUrlSafety()

    return res.status(200).json({
      success: true,
      targetUrl,
      qrCode: qrDataUrl,
      qrBaseUrlIsSafe: safety.safe,
      qrBaseUrlReason: safety.reason,
      baseUrl: getPublicAppUrl(),
      table: {
        id: table._id,
        number: table.number,
        label: table.label,
        section: table.section,
        isActive: table.isActive,
        qrToken: table.qrToken,
        qrTokenRotatedAt: table.qrTokenRotatedAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/tables/qr/all
 * @desc    Get QR codes for all active tables in restaurant (for printing)
 * @access  Owner, Manager
 */
export const getAllTablesQR = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId

    const restaurant = await Restaurant.findById(restaurantId).select('slug name')
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const tables = await Table.find({ restaurantId, isActive: true })
      .select('+qrToken')
      .sort({ number: 1 })
      .collation({ locale: 'en', numericOrdering: true })

    const qrBaseUrlIsSafe = isUrlSafeForQr()

    const qrList = await Promise.all(
      tables.map(async (table) => {
        if (!table.qrToken) {
          table.qrToken = generateQrToken()
          table.qrTokenRotatedAt = new Date()
          await table.save()
        }

        const targetUrl = formatTableQrUrl(restaurant.slug, table.number, table.qrToken)
        const qrCode = await QRCode.toDataURL(targetUrl, {
          margin: 2,
          width: 320,
          color: { dark: '#000000', light: '#ffffff' },
        })

        // Also generate SVG for crisp high-resolution printing
        const qrSvg = await QRCode.toString(targetUrl, {
          type: 'svg',
          margin: 1,
          color: { dark: '#000000', light: '#ffffff' },
        })

        return {
          id: table._id,
          number: table.number,
          label: table.label,
          section: table.section,
          targetUrl,
          qrCode,
          qrSvg,
          qrToken: table.qrToken,
          qrTokenRotatedAt: table.qrTokenRotatedAt,
        }
      })
    )

    const safety = checkQrBaseUrlSafety()

    return res.status(200).json({
      success: true,
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug,
      },
      qrBaseUrlIsSafe: safety.safe,
      qrBaseUrlReason: safety.reason,
      baseUrl: getPublicAppUrl(),
      count: qrList.length,
      data: qrList,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/tables/:id/qr/rotate
 * @desc    Rotate QR security token for a single table
 * @access  Owner, Manager
 */
export const rotateTableQR = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID' })
    }

    const table = await Table.findOne({ _id: id, restaurantId }).select('+qrToken')
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found in your restaurant' })
    }

    const restaurant = await Restaurant.findById(restaurantId).select('slug name')
    table.qrToken = generateQrToken()
    table.qrTokenRotatedAt = new Date()
    await table.save()

    const targetUrl = formatTableQrUrl(restaurant?.slug || 'unknown', table.number, table.qrToken)

    return res.status(200).json({
      success: true,
      message: `QR code rotated for Table ${table.number}`,
      table: {
        id: table._id,
        number: table.number,
        label: table.label,
        qrToken: table.qrToken,
        qrUrl: targetUrl,
        qrTokenRotatedAt: table.qrTokenRotatedAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/tables/qr/rotate-all
 * @desc    Rotate QR security tokens for ALL tables in the restaurant
 * @access  Owner, Manager
 */
export const rotateAllTablesQR = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const restaurant = await Restaurant.findById(restaurantId).select('slug name')

    const tables = await Table.find({ restaurantId }).select('+qrToken')
    for (const t of tables) {
      t.qrToken = generateQrToken()
      t.qrTokenRotatedAt = new Date()
      await t.save()
    }

    return res.status(200).json({
      success: true,
      message: `Successfully regenerated QR codes for ${tables.length} tables`,
      count: tables.length,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/tables/status
 * @desc    Get live status of all active tables with their active session & pending orders
 * @access  Owner, Manager, Reception
 */
export const getTablesStatus = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId

    // 1. Fetch all active tables sorted numerically where possible
    const tables = await Table.find({ restaurantId, isActive: true })
    tables.sort((a, b) => {
      const numA = parseInt(a.number, 10)
      const numB = parseInt(b.number, 10)
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB
      return a.number.localeCompare(b.number)
    })

    // 2. Fetch all open sessions for these tables
    const openSessions = await TableSession.find({
      restaurantId,
      status: 'open',
    })

    const sessionByTableId = new Map(openSessions.map((s) => [s.tableId.toString(), s]))

    // 3. For each open session, find non-cancelled orders to compute hasPendingOrders and orderCount
    const sessionIds = openSessions.map((s) => s._id)
    const { Order } = await import('../models/Order.js')
    const activeOrders = await Order.find({
      sessionId: { $in: sessionIds },
      status: { $ne: 'cancelled' },
    })

    const ordersBySessionId = new Map()
    for (const ord of activeOrders) {
      const sId = ord.sessionId.toString()
      if (!ordersBySessionId.has(sId)) {
        ordersBySessionId.set(sId, [])
      }
      ordersBySessionId.get(sId).push(ord)
    }

    // 4. Assemble table status array
    const result = tables.map((tbl) => {
      const session = sessionByTableId.get(tbl._id.toString())
      if (!session) {
        return {
          tableId: tbl._id,
          number: tbl.number,
          label: tbl.label,
          section: tbl.section,
          session: null,
        }
      }

      const sessionOrders = ordersBySessionId.get(session._id.toString()) || []
      const hasPendingOrders = sessionOrders.some((ord) => ord.status !== 'served')

      return {
        tableId: tbl._id,
        number: tbl.number,
        label: tbl.label,
        section: tbl.section,
        session: {
          sessionId: session._id,
          startedAt: session.createdAt,
          orderCount: sessionOrders.length,
          subtotal: session.subtotal,
          tax: session.tax,
          serviceCharge: session.serviceCharge,
          total: session.total,
          hasPendingOrders,
        },
      }
    })

    return res.status(200).json({
      success: true,
      tables: result,
    })
  } catch (error) {
    next(error)
  }
}
