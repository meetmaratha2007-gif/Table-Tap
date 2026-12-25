import mongoose from 'mongoose'
import { Order } from '../models/Order.js'
import { TableSession } from '../models/TableSession.js'
import { Bill } from '../models/Bill.js'
import { MenuItem } from '../models/MenuItem.js'
import { Restaurant } from '../models/Restaurant.js'
import { syncBulkToGoogleSheet } from '../utils/googleSheetsService.js'

const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000

/**
 * Get date range in Asia/Kolkata timezone
 */
const getKolkataDateRanges = (range) => {
  const now = new Date()
  const kolkataNow = new Date(now.getTime() + KOLKATA_OFFSET_MS)

  const kolkataYear = kolkataNow.getUTCFullYear()
  const kolkataMonth = kolkataNow.getUTCMonth()
  const kolkataDate = kolkataNow.getUTCDate()

  // Start of today in UTC
  const startOfTodayUtc = new Date(
    Date.UTC(kolkataYear, kolkataMonth, kolkataDate) - KOLKATA_OFFSET_MS
  )

  // Start of 7 days ago (6 days prior + today = 7 days) in UTC
  const startOf7dUtc = new Date(
    Date.UTC(kolkataYear, kolkataMonth, kolkataDate - 6) - KOLKATA_OFFSET_MS
  )

  const startTime = range === 'today' ? startOfTodayUtc : startOf7dUtc

  return { startTime, startOfTodayUtc, startOf7dUtc, kolkataYear, kolkataMonth, kolkataDate }
}

/**
 * Format Date to YYYY-MM-DD in Asia/Kolkata
 */
const formatKolkataDate = (date) => {
  const kDate = new Date(date.getTime() + KOLKATA_OFFSET_MS)
  const y = kDate.getUTCFullYear()
  const m = String(kDate.getUTCMonth() + 1).padStart(2, '0')
  const d = String(kDate.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * @route   GET /api/reports/summary?range=today|7d
 * @desc    Get dashboard reports summary
 * @access  Owner, Manager only
 */
export const getReportsSummary = async (req, res, next) => {
  try {
    const { range } = req.query
    const restaurantId = req.user.restaurantId

    // 1. Validate range parameter
    if (!range || (range !== 'today' && range !== '7d')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid range parameter. Valid values are: today, 7d.',
      })
    }

    const { startTime, startOf7dUtc, kolkataYear, kolkataMonth, kolkataDate } =
      getKolkataDateRanges(range)

    // 2. Count non-cancelled QR orders + manual Counter POS bills within range (no double-counting)
    const [qrOrdersCount, manualBillsCount] = await Promise.all([
      Order.countDocuments({
        restaurantId,
        status: { $ne: 'cancelled' },
        createdAt: { $gte: startTime },
      }),
      Bill.countDocuments({
        restaurantId,
        sessionId: null,
        paymentStatus: 'paid',
        paidAt: { $gte: startTime },
      }),
    ])
    const ordersCount = qrOrdersCount + manualBillsCount

    // 3. Collection (sum of PAID TableSessions + PAID manual Bills with sessionId: null)
    // Use integer paise internally to avoid floating-point inaccuracies
    const [collectionAggregation, manualCollectionAggregation] = await Promise.all([
      TableSession.aggregate([
        {
          $match: {
            restaurantId,
            paymentStatus: 'paid',
            paidAt: { $gte: startTime },
          },
        },
        {
          $group: {
            _id: null,
            totalRupees: { $sum: '$total' },
          },
        },
      ]),
      Bill.aggregate([
        {
          $match: {
            restaurantId,
            sessionId: null,
            paymentStatus: 'paid',
            paidAt: { $gte: startTime },
          },
        },
        {
          $group: {
            _id: null,
            totalRupees: { $sum: '$total' },
          },
        },
      ]),
    ])

    const rawCollectionRupees =
      (collectionAggregation[0]?.totalRupees || 0) +
      (manualCollectionAggregation[0]?.totalRupees || 0)
    const collectionPaise = Math.round(rawCollectionRupees * 100)
    const collection = collectionPaise / 100

    // 4. Average Order Value
    const averageOrderValue =
      ordersCount > 0 ? Math.round((collection / ordersCount) * 100) / 100 : 0

    // 5. Open tables currently
    const openTablesNow = await TableSession.countDocuments({
      restaurantId,
      status: { $in: ['open', 'billed'] },
    })

    // 6. 7-day daily series (always 7 days regardless of range for chart view)
    // Generate the 7 days array
    const dateMap = new Map()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(kolkataYear, kolkataMonth, kolkataDate - i))
      const dateStr = d.toISOString().split('T')[0]
      dateMap.set(dateStr, { date: dateStr, orders: 0, collection: 0, paise: 0 })
    }

    // Aggregate orders by day for the 7 days
    const dailyOrders = await Order.aggregate([
      {
        $match: {
          restaurantId,
          status: { $ne: 'cancelled' },
          createdAt: { $gte: startOf7dUtc },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'Asia/Kolkata',
            },
          },
          count: { $sum: 1 },
        },
      },
    ])

    for (const item of dailyOrders) {
      if (dateMap.has(item._id)) {
        dateMap.get(item._id).orders = item.count
      }
    }

    // Aggregate paid manual Counter POS bills (sessionId: null) by day for the 7 days
    const [dailyCollections, dailyManualBills] = await Promise.all([
      TableSession.aggregate([
        {
          $match: {
            restaurantId,
            paymentStatus: 'paid',
            paidAt: { $gte: startOf7dUtc },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$paidAt',
                timezone: 'Asia/Kolkata',
              },
            },
            total: { $sum: '$total' },
          },
        },
      ]),
      Bill.aggregate([
        {
          $match: {
            restaurantId,
            sessionId: null,
            paymentStatus: 'paid',
            paidAt: { $gte: startOf7dUtc },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$paidAt',
                timezone: 'Asia/Kolkata',
              },
            },
            total: { $sum: '$total' },
            count: { $sum: 1 },
          },
        },
      ]),
    ])

    for (const item of dailyCollections) {
      if (dateMap.has(item._id)) {
        const paise = Math.round((item.total || 0) * 100)
        dateMap.get(item._id).paise += paise
        dateMap.get(item._id).collection = dateMap.get(item._id).paise / 100
      }
    }

    for (const item of dailyManualBills) {
      if (dateMap.has(item._id)) {
        const paise = Math.round((item.total || 0) * 100)
        dateMap.get(item._id).paise += paise
        dateMap.get(item._id).collection = dateMap.get(item._id).paise / 100
        dateMap.get(item._id).orders += item.count || 0
      }
    }

    const dailySeries = Array.from(dateMap.values()).map(({ date, orders, collection }) => ({
      date,
      orders,
      collection,
    }))

    // 7. Top 5 dishes by quantity (non-cancelled within range)
    const topDishes = await Order.aggregate([
      {
        $match: {
          restaurantId,
          status: { $ne: 'cancelled' },
          createdAt: { $gte: startTime },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          quantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          name: '$_id',
          quantity: 1,
        },
      },
    ])

    // 8. Orders waiting over 10 minutes right now
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
    const waitingOverTenMinutes = await Order.countDocuments({
      restaurantId,
      status: { $in: ['placed', 'with_staff'] },
      createdAt: { $lt: tenMinutesAgo },
    })

    // 9. Unavailable dishes (names only, max 10)
    const unavailableItems = await MenuItem.find({
      restaurantId,
      isAvailable: false,
    })
      .select('name')
      .limit(10)

    const unavailableDishes = unavailableItems.map((item) => item.name)

    return res.status(200).json({
      success: true,
      range,
      ordersCount,
      collection,
      averageOrderValue,
      openTablesNow,
      dailySeries,
      topDishes,
      waitingOverTenMinutes,
      unavailableDishes,
    })
  } catch (error) {
    next(error)
  }
}

const getDetailedStartTime = (range) => {
  if (range === 'all') return null
  const now = new Date()
  const kolkataNow = new Date(now.getTime() + KOLKATA_OFFSET_MS)
  const y = kolkataNow.getUTCFullYear()
  const m = kolkataNow.getUTCMonth()
  const d = kolkataNow.getUTCDate()

  if (range === 'today') {
    return new Date(Date.UTC(y, m, d) - KOLKATA_OFFSET_MS)
  }
  if (range === '30d') {
    return new Date(Date.UTC(y, m, d - 29) - KOLKATA_OFFSET_MS)
  }
  // default 7d
  return new Date(Date.UTC(y, m, d - 6) - KOLKATA_OFFSET_MS)
}

const computeDetailedReportData = async (restaurantId, range = 'today') => {
  const validRanges = ['today', '7d', '30d', 'all']
  const normalizedRange = validRanges.includes(range) ? range : 'today'
  const startTime = getDetailedStartTime(normalizedRange)

  const restaurant = await Restaurant.findById(restaurantId)
    .select('name settings.taxPercent settings.serviceChargePercent')
    .lean()

  const taxPercent = restaurant?.settings?.taxPercent ?? 0
  const serviceChargePercent = restaurant?.settings?.serviceChargePercent ?? 0

  const matchQuery = {
    restaurantId,
    paymentStatus: 'paid',
  }
  if (startTime) {
    matchQuery.paidAt = { $gte: startTime }
  }

  const paidSessions = await TableSession.find(matchQuery)
    .sort({ paidAt: -1 })
    .limit(500)
    .lean()

  let subtotalPaise = 0
  let taxPaise = 0
  let serviceChargePaise = 0
  let tipPaise = 0
  let grossPaise = 0

  const methodTotals = {
    upi: { method: 'upi', label: 'UPI', paise: 0, count: 0 },
    card: { method: 'card', label: 'Card', paise: 0, count: 0 },
    cash: { method: 'cash', label: 'Cash', paise: 0, count: 0 },
    bank_transfer: { method: 'bank_transfer', label: 'Bank Transfer', paise: 0, count: 0 },
  }

  const records = paidSessions.map((s) => {
    const sSub = Math.round((s.subtotal || 0) * 100)
    const sTax = Math.round((s.tax || 0) * 100)
    const sSvc = Math.round((s.serviceCharge || 0) * 100)
    const sTip = Math.round((s.tipAmount || 0) * 100)
    const sTotal = Math.round((s.total || 0) * 100)

    subtotalPaise += sSub
    taxPaise += sTax
    serviceChargePaise += sSvc
    tipPaise += sTip
    grossPaise += sTotal

    const mKey = methodTotals[s.paymentMethod] ? s.paymentMethod : 'cash'
    methodTotals[mKey].paise += sTotal
    methodTotals[mKey].count += 1

    return {
      id: s._id.toString(),
      tableNumber: s.tableNumber,
      customerName: s.customerName || 'Walk-in Guest',
      customerPhone: s.customerPhone || '',
      subtotal: sSub / 100,
      tax: sTax / 100,
      serviceCharge: sSvc / 100,
      tipAmount: sTip / 100,
      total: sTotal / 100,
      paymentMethod: mKey,
      paymentMethodLabel: methodTotals[mKey].label,
      paidByName: s.paidByName || '',
      paidAt: s.paidAt || s.updatedAt,
      date: s.paidAt ? formatKolkataDate(new Date(s.paidAt)) : '',
    }
  })

  const paymentBreakdown = ['upi', 'card', 'cash', 'bank_transfer']
    .filter((k) => k !== 'bank_transfer' || methodTotals[k].count > 0)
    .map((k) => {
      const item = methodTotals[k]
      const amount = item.paise / 100
      const percent =
        grossPaise > 0 ? Math.round((item.paise / grossPaise) * 1000) / 10 : 0
      return {
        method: item.method,
        label: item.label,
        amount,
        count: item.count,
        percent,
      }
    })

  return {
    range: normalizedRange,
    restaurantName: restaurant?.name || 'KhanaPe Cafe',
    taxPercent,
    serviceChargePercent,
    grossSales: grossPaise / 100,
    netSubtotal: subtotalPaise / 100,
    taxTotal: taxPaise / 100,
    serviceChargeTotal: serviceChargePaise / 100,
    tipTotal: tipPaise / 100,
    paidBillsCount: paidSessions.length,
    paymentBreakdown,
    records,
  }
}

const escapeCsvField = (val) => {
  const str = String(val ?? '')
  // Prevent CSV formula injection & wrap fields with commas/quotes/newlines
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

/**
 * @route   GET /api/reports/detailed?range=today|7d|30d|all
 * @desc    Get gross sales, tax/GST, service charges, payment breakdown %, and paid records
 * @access  Owner, Manager only
 */
export const getDetailedReport = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const range = String(req.query.range || 'today').toLowerCase()
    const report = await computeDetailedReportData(restaurantId, range)

    return res.status(200).json({
      success: true,
      ...report,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/reports/export-csv?range=today|7d|30d|all
 * @desc    Download CSV sales & payment breakdown report
 * @access  Owner, Manager only
 */
export const exportReportCsv = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const range = String(req.query.range || 'today').toLowerCase()
    const report = await computeDetailedReportData(restaurantId, range)

    const lines = [
      ['KhanaPe Sales & Payment Report', report.restaurantName, `Range: ${report.range}`]
        .map(escapeCsvField)
        .join(','),
      [],
      ['SUMMARY', 'Value'].map(escapeCsvField).join(','),
      ['Gross Sales (INR)', report.grossSales.toFixed(2)].map(escapeCsvField).join(','),
      ['Net Subtotal (INR)', report.netSubtotal.toFixed(2)].map(escapeCsvField).join(','),
      [`Tax / GST (${report.taxPercent}%) (INR)`, report.taxTotal.toFixed(2)]
        .map(escapeCsvField)
        .join(','),
      [
        `Service Charges (${report.serviceChargePercent}%) (INR)`,
        report.serviceChargeTotal.toFixed(2),
      ]
        .map(escapeCsvField)
        .join(','),
      ['Tips Collected (INR)', report.tipTotal.toFixed(2)].map(escapeCsvField).join(','),
      ['Paid Bills Count', report.paidBillsCount].map(escapeCsvField).join(','),
      [],
      ['PAYMENT RECORDS BREAKDOWN', 'Bills', 'Amount (INR)', 'Share (%)']
        .map(escapeCsvField)
        .join(','),
      ...report.paymentBreakdown.map((p) =>
        [p.label, p.count, p.amount.toFixed(2), `${p.percent}%`].map(escapeCsvField).join(',')
      ),
      [],
      [
        'Date',
        'Table',
        'Customer',
        'Phone',
        'Subtotal (INR)',
        'Tax / GST (INR)',
        'Service Charge (INR)',
        'Tip (INR)',
        'Total (INR)',
        'Payment Method',
        'Settled By',
      ]
        .map(escapeCsvField)
        .join(','),
      ...report.records.map((r) =>
        [
          r.date,
          r.tableNumber,
          r.customerName,
          r.customerPhone,
          r.subtotal.toFixed(2),
          r.tax.toFixed(2),
          r.serviceCharge.toFixed(2),
          r.tipAmount.toFixed(2),
          r.total.toFixed(2),
          r.paymentMethodLabel,
          r.paidByName,
        ]
          .map(escapeCsvField)
          .join(',')
      ),
    ]

    const csvContent = '\uFEFF' + lines.join('\r\n')
    const filename = `tabletap-report-${report.range}-${formatKolkataDate(new Date())}.csv`

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    return res.status(200).send(csvContent)
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/reports/sync-google-sheet
 * @desc    Sync Orders & Paid Payment Records for range to configured Google Sheet
 * @access  Owner, Manager
 */
export const syncGoogleSheet = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const range = req.body?.range || req.query?.range || 'today'
    const validRanges = ['today', '7d', '30d', 'all']
    const normalizedRange = validRanges.includes(range) ? range : 'today'
    const startTime = getDetailedStartTime(normalizedRange)

    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const orderFilter = { restaurantId }
    const sessionFilter = { restaurantId, paymentStatus: 'paid' }
    if (startTime) {
      orderFilter.createdAt = { $gte: startTime }
      sessionFilter.paidAt = { $gte: startTime }
    }

    const [orders, paidSessions, allOrderSessions] = await Promise.all([
      Order.find(orderFilter).sort({ createdAt: 1 }).lean(),
      TableSession.find(sessionFilter).sort({ paidAt: 1 }).lean(),
      TableSession.find({ restaurantId })
        .select('_id customerName customerPhone tableNumber')
        .lean(),
    ])

    const sessionsMap = new Map(allOrderSessions.map((s) => [s._id.toString(), s]))
    const result = await syncBulkToGoogleSheet({
      restaurant,
      orders,
      sessions: paidSessions,
      sessionsMap,
    })

    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: result.reason || 'Unable to sync with Google Sheets',
      })
    }

    return res.status(200).json({
      success: true,
      message: `Synced ${result.ordersCount} orders & ${result.paymentsCount} payments to Google Sheet`,
      ordersCount: result.ordersCount,
      paymentsCount: result.paymentsCount,
      syncedAt: new Date().toISOString(),
    })
  } catch (error) {
    next(error)
  }
}
