import { Restaurant } from '../models/Restaurant.js'

export const DEFAULT_GOOGLE_SHEET_ID = '1BYTgY2gaCS69w_NJvQgUV2MwepA2lE8xLubx0w8m5zA'

const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000

const METHOD_LABELS = {
  upi: 'UPI',
  card: 'Card',
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
}

export function formatKolkataTimestamp(dateVal) {
  const d = dateVal ? new Date(dateVal) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  const k = new Date(d.getTime() + KOLKATA_OFFSET_MS)
  const y = k.getUTCFullYear()
  const m = String(k.getUTCMonth() + 1).padStart(2, '0')
  const day = String(k.getUTCDate()).padStart(2, '0')
  const hh = String(k.getUTCHours()).padStart(2, '0')
  const mm = String(k.getUTCMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${hh}:${mm}`
}

export function buildOrderSheetRow(order, session = null, restaurant = null) {
  const items = Array.isArray(order?.items) ? order.items : []
  const itemsSummary = items
    .map((it) => {
      const sizeStr = it.selectedSize?.name ? ` (${it.selectedSize.name})` : ''
      const dealsStr = (it.selectedDeals || []).length
        ? ` [${it.selectedDeals.map((d) => d.title).join(', ')}]`
        : ''
      return `${it.quantity || 1}x ${it.name || 'Item'}${sizeStr}${dealsStr}`
    })
    .join(', ')

  let subtotalPaise = 0
  for (const it of items) {
    const base = Math.round((Number(it.price) || 0) * 100)
    const size = it.selectedSize?.price ? Math.round((Number(it.selectedSize.price) || 0) * 100) : 0
    const extras = (it.extras || []).reduce(
      (s, ex) => s + Math.round((Number(ex.price) || 0) * 100),
      0
    )
    const deals = (it.selectedDeals || []).reduce(
      (s, dl) => s + Math.round((Number(dl.price) || 0) * 100),
      0
    )
    subtotalPaise += (base + size + extras + deals) * (it.quantity || 1)
  }

  const taxPct = Number(restaurant?.settings?.taxPercent) || 0
  const svcPct = Number(restaurant?.settings?.serviceChargePercent) || 0
  const taxPaise = Math.round((subtotalPaise * taxPct) / 100)
  const svcPaise = Math.round((subtotalPaise * svcPct) / 100)
  const subtotal = Number((subtotalPaise / 100).toFixed(2))
  const total = Number(((subtotalPaise + taxPaise + svcPaise) / 100).toFixed(2))

  return [
    `#${order?.orderNumber || order?._id || ''}`,
    formatKolkataTimestamp(order?.createdAt),
    `Table ${order?.tableNumber || session?.tableNumber || ''}`,
    session?.customerName || 'Walk-in Guest',
    session?.customerPhone || '',
    itemsSummary,
    subtotal,
    0,
    total,
    String(order?.status || 'placed'),
  ]
}

export function buildPaymentSheetRow(session) {
  const methodKey = String(session?.paymentMethod || 'cash').toLowerCase()
  return [
    String(session?._id || session?.id || ''),
    formatKolkataTimestamp(session?.paidAt || session?.updatedAt),
    `Table ${session?.tableNumber || ''}`,
    session?.customerName || 'Walk-in Guest',
    session?.customerPhone || '',
    METHOD_LABELS[methodKey] || methodKey.toUpperCase(),
    Number((Number(session?.subtotal) || 0).toFixed(2)),
    Number((Number(session?.tax) || 0).toFixed(2)),
    Number((Number(session?.serviceCharge) || 0).toFixed(2)),
    Number((Number(session?.tipAmount) || 0).toFixed(2)),
    Number((Number(session?.discountAmount) || 0).toFixed(2)),
    Number((Number(session?.total) || 0).toFixed(2)),
  ]
}

async function postToAppsScript(webhookUrl, payload) {
  const url = String(webhookUrl || '').trim()
  if (!url || !/^https:\/\/[^\s]+$/i.test(url)) {
    return { ok: false, skipped: true, reason: 'Webhook URL not configured' }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (!res.ok) {
      return { ok: false, status: res.status, reason: `HTTP ${res.status}` }
    }
    return { ok: true }
  } catch (err) {
    clearTimeout(timer)
    return { ok: false, reason: err?.message || 'Webhook request failed' }
  }
}

export async function syncOrderToGoogleSheet(restaurantOrId, order, session = null) {
  try {
    const restaurant =
      restaurantOrId?.settings !== undefined
        ? restaurantOrId
        : await Restaurant.findById(restaurantOrId).select('settings').lean()

    if (!restaurant?.settings?.googleSheetsAutoSync) return
    const webhookUrl = restaurant?.settings?.googleSheetsWebhookUrl
    if (!webhookUrl) return

    const sheetId = restaurant?.settings?.googleSheetsId || DEFAULT_GOOGLE_SHEET_ID
    const row = buildOrderSheetRow(order, session, restaurant)
    const result = await postToAppsScript(webhookUrl, {
      action: 'upsertOrder',
      sheetId,
      row,
    })

    if (result.ok) {
      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $set: { 'settings.googleSheetsLastSyncedAt': new Date() } }
      )
    }
  } catch (err) {
    console.warn('[GoogleSheetsSync] Order sync skipped:', err.message)
  }
}

export async function syncPaymentToGoogleSheet(restaurantOrId, session) {
  try {
    const restaurant =
      restaurantOrId?.settings !== undefined
        ? restaurantOrId
        : await Restaurant.findById(restaurantOrId).select('settings').lean()

    if (!restaurant?.settings?.googleSheetsAutoSync) return
    const webhookUrl = restaurant?.settings?.googleSheetsWebhookUrl
    if (!webhookUrl) return

    const sheetId = restaurant?.settings?.googleSheetsId || DEFAULT_GOOGLE_SHEET_ID
    const row = buildPaymentSheetRow(session)
    const result = await postToAppsScript(webhookUrl, {
      action: 'upsertPayment',
      sheetId,
      row,
    })

    if (result.ok) {
      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $set: { 'settings.googleSheetsLastSyncedAt': new Date() } }
      )
    }
  } catch (err) {
    console.warn('[GoogleSheetsSync] Payment sync skipped:', err.message)
  }
}

export async function syncBulkToGoogleSheet({
  restaurant,
  orders = [],
  sessions = [],
  sessionsMap = new Map(),
}) {
  const webhookUrl = restaurant?.settings?.googleSheetsWebhookUrl
  if (!webhookUrl) {
    return {
      ok: false,
      reason: 'Google Apps Script Web App URL is not configured yet.',
    }
  }

  const sheetId = restaurant?.settings?.googleSheetsId || DEFAULT_GOOGLE_SHEET_ID
  const orderRows = orders.map((ord) => {
    const sess = sessionsMap.get(ord.sessionId?.toString()) || null
    return buildOrderSheetRow(ord, sess, restaurant)
  })
  const paymentRows = sessions.map((sess) => buildPaymentSheetRow(sess))

  const result = await postToAppsScript(webhookUrl, {
    action: 'bulkSync',
    sheetId,
    orderRows,
    paymentRows,
  })

  if (result.ok) {
    await Restaurant.updateOne(
      { _id: restaurant._id },
      { $set: { 'settings.googleSheetsLastSyncedAt': new Date() } }
    )
  }

  return {
    ...result,
    ordersCount: orderRows.length,
    paymentsCount: paymentRows.length,
  }
}
