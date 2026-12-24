import crypto from 'crypto'
import { Restaurant } from '../models/Restaurant.js'

export const DEFAULT_GOOGLE_SHEET_ID = '1BYTgY2gaCS69w_NJvQgUV2MwepA2lE8xLubx0w8m5zA'

const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000

const ORDERS_HEADERS = [
  'Order #',
  'Date & Time',
  'Table',
  'Customer Name',
  'Phone',
  'Items',
  'Subtotal (INR)',
  'Discount (INR)',
  'Total (INR)',
  'Status',
]

const PAYMENTS_HEADERS = [
  'Session ID',
  'Paid At',
  'Table',
  'Customer Name',
  'Phone',
  'Payment Mode',
  'Subtotal (INR)',
  'Tax (INR)',
  'Service Charge (INR)',
  'Tip (INR)',
  'Discount (INR)',
  'Total Paid (INR)',
]

const METHOD_LABELS = {
  upi: 'UPI',
  card: 'Card',
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
}

/**
 * Extract a Google Spreadsheet ID from either a full Google Sheets URL or a raw ID.
 */
export function extractGoogleSheetId(input) {
  const raw = String(input || '').trim()
  if (!raw) return ''
  const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{15,})/i)
  if (urlMatch?.[1]) return urlMatch[1]
  if (/^[a-zA-Z0-9-_]{15,120}$/.test(raw)) return raw
  return ''
}

/**
 * Verify a URL is a real deployed Google Apps Script Web App (/exec) URL,
 * not a Google Sheet link or editor URL (which return HTTP 405 on POST).
 */
export function isValidAppsScriptWebhookUrl(input) {
  const raw = String(input || '').trim()
  if (!raw) return false
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec(\?.*)?$/i.test(raw)
}

let cachedToken = null
let cachedTokenExp = 0

function parseServiceAccount() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  if (!raw || !raw.trim()) return null
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.client_email && parsed?.private_key) {
      return {
        client_email: parsed.client_email,
        private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
      }
    }
  } catch (err) {
    console.warn('[GoogleSheetsSync] Invalid GOOGLE_SERVICE_ACCOUNT_JSON:', err.message)
  }
  return null
}

export function getSheetsBridgeStatus() {
  const sa = parseServiceAccount()
  const globalWebhook = String(process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim()
  const validGlobalWebhook = isValidAppsScriptWebhookUrl(globalWebhook)
  return {
    bridgeReady: Boolean(sa || validGlobalWebhook),
    mode: sa ? 'service_account' : validGlobalWebhook ? 'global_webhook' : 'none',
    serviceAccountEmail: sa?.client_email || '',
  }
}

async function getServiceAccountAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000)
  if (cachedToken && cachedTokenExp - 60 > now) {
    return cachedToken
  }

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url')
  const claims = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  ).toString('base64url')

  const signingInput = `${header}.${claims}`
  const signer = crypto.createSign('RSA-SHA256')
  signer.update(signingInput)
  const signature = signer.sign(sa.private_key, 'base64url')
  const assertion = `${signingInput}.${signature}`

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  const json = await res.json()
  if (!res.ok || !json?.access_token) {
    throw new Error(json?.error_description || 'Google OAuth token exchange failed')
  }
  cachedToken = json.access_token
  cachedTokenExp = now + (Number(json.expires_in) || 3600)
  return cachedToken
}

async function sheetsApiFetch(url, token, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    })
    clearTimeout(timer)
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const msg = data?.error?.message || `Google Sheets HTTP ${res.status}`
      throw new Error(msg)
    }
    return data
  } finally {
    clearTimeout(timer)
  }
}

async function ensureTabsAndHeaders(sheetId, token) {
  const meta = await sheetsApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}?fields=sheets.properties.title`,
    token
  )
  const existingTitles = new Set(
    (meta.sheets || []).map((s) => s.properties?.title).filter(Boolean)
  )

  const addRequests = []
  if (!existingTitles.has('Orders')) {
    addRequests.push({ addSheet: { properties: { title: 'Orders' } } })
  }
  if (!existingTitles.has('Payments')) {
    addRequests.push({ addSheet: { properties: { title: 'Payments' } } })
  }

  if (addRequests.length > 0) {
    await sheetsApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ requests: addRequests }),
      }
    )
  }

  const headerReads = await sheetsApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      sheetId
    )}/values:batchGet?ranges=${encodeURIComponent('Orders!A1:J1')}&ranges=${encodeURIComponent(
      'Payments!A1:L1'
    )}`,
    token
  )

  const headerWrites = []
  const orderHeaderVals = headerReads?.valueRanges?.[0]?.values?.[0] || []
  const paymentHeaderVals = headerReads?.valueRanges?.[1]?.values?.[0] || []

  if (orderHeaderVals.length === 0) {
    headerWrites.push({ range: 'Orders!A1:J1', values: [ORDERS_HEADERS] })
  }
  if (paymentHeaderVals.length === 0) {
    headerWrites.push({ range: 'Payments!A1:L1', values: [PAYMENTS_HEADERS] })
  }

  if (headerWrites.length > 0) {
    await sheetsApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        sheetId
      )}/values:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: headerWrites,
        }),
      }
    )
  }
}

async function upsertRowsToTab(sheetId, tabName, rows, token) {
  if (!rows || rows.length === 0) return

  const colRes = await sheetsApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      sheetId
    )}/values/${encodeURIComponent(`${tabName}!A:A`)}`,
    token
  )
  const existingCol = (colRes.values || []).map((r) => String(r?.[0] || ''))
  const keyToRowIndex = new Map()
  for (let i = 1; i < existingCol.length; i++) {
    if (existingCol[i]) keyToRowIndex.set(existingCol[i], i + 1)
  }

  const updates = []
  const appends = []
  for (const row of rows) {
    const key = String(row?.[0] || '')
    if (!key) continue
    const existingRow = keyToRowIndex.get(key)
    if (existingRow) {
      updates.push({
        range: `${tabName}!A${existingRow}`,
        values: [row],
      })
    } else {
      appends.push(row)
    }
  }

  if (updates.length > 0) {
    await sheetsApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        sheetId
      )}/values:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updates,
        }),
      }
    )
  }

  if (appends.length > 0) {
    await sheetsApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        sheetId
      )}/values/${encodeURIComponent(`${tabName}!A:A`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ values: appends }),
      }
    )
  }
}

async function syncViaServiceAccount(sa, sheetId, orderRows = [], paymentRows = []) {
  const token = await getServiceAccountAccessToken(sa)
  await ensureTabsAndHeaders(sheetId, token)
  await upsertRowsToTab(sheetId, 'Orders', orderRows, token)
  await upsertRowsToTab(sheetId, 'Payments', paymentRows, token)
  return { ok: true }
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

function formatTableLabel(raw) {
  const val = String(raw || '').trim()
  if (!val) return ''
  if (/^walk[- ]?in/i.test(val) || /^counter/i.test(val) || /^table\b/i.test(val)) {
    return val
  }
  return `Table ${val}`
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

  const sessionTag = String(order?.sessionId || session?._id || order?._id || '')
    .slice(-4)
    .toUpperCase()
  const sheetOrderKey = order?.orderNumber
    ? sessionTag
      ? `#${order.orderNumber}-${sessionTag}`
      : `#${order.orderNumber}`
    : `#${String(order?._id || '')}`

  return [
    sheetOrderKey,
    formatKolkataTimestamp(order?.createdAt),
    formatTableLabel(order?.tableNumber || session?.tableNumber || ''),
    String(session?.customerName || '').trim() || 'Walk-in Guest',
    String(session?.customerPhone || '').trim(),
    itemsSummary,
    subtotal,
    0,
    total,
    String(order?.status || 'placed'),
  ]
}

export function buildBillOrderSheetRow(bill) {
  const items = Array.isArray(bill?.items) ? bill.items : []
  const itemsSummary = items
    .map((it) => `${it.quantity || 1}x ${it.name || 'Item'}`)
    .join(', ')

  const key = bill?.billNumber
    ? `BILL-${bill.billNumber}`
    : `BILL-${String(bill?._id || bill?.id || '')}`

  return [
    key,
    formatKolkataTimestamp(bill?.createdAt),
    formatTableLabel(bill?.tableNumber || 'Walk-in'),
    String(bill?.customerName || '').trim() || 'Walk-in Guest',
    String(bill?.customerPhone || '').trim(),
    itemsSummary,
    Number((Number(bill?.subtotal) || 0).toFixed(2)),
    Number((Number(bill?.discountAmount) || 0).toFixed(2)),
    Number((Number(bill?.total) || 0).toFixed(2)),
    String(bill?.paymentStatus || 'unpaid'),
  ]
}

export function buildPaymentSheetRow(session) {
  const methodKey = String(session?.paymentMethod || 'cash').toLowerCase()
  return [
    String(session?._id || session?.id || ''),
    formatKolkataTimestamp(session?.paidAt || session?.updatedAt),
    formatTableLabel(session?.tableNumber || ''),
    String(session?.customerName || '').trim() || 'Walk-in Guest',
    String(session?.customerPhone || '').trim(),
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
  if (!url) {
    return { ok: false, skipped: true, reason: 'Webhook URL not configured' }
  }
  if (!isValidAppsScriptWebhookUrl(url)) {
    return {
      ok: false,
      reason:
        'Invalid Apps Script URL. Do NOT paste the Google Sheet link in the Bridge box — paste the deployed Web App URL (https://script.google.com/macros/s/.../exec).',
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: controller.signal,
    })

    // Google Apps Script executes doPost(e) on POST and returns 302 -> script.googleusercontent.com
    // Follow the redirect with GET (never POST) to avoid HTTP 405 Method Not Allowed.
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location')
      if (location) {
        res = await fetch(location, {
          method: 'GET',
          signal: controller.signal,
        })
      }
    }

    clearTimeout(timer)
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        reason:
          res.status === 405
            ? 'Google Apps Script returned HTTP 405. Make sure you deployed as Web App ("Execute as: Me", "Who has access: Anyone") and copied the /exec URL.'
            : `Google Sheets Bridge error (HTTP ${res.status}). Check your Apps Script deployment permissions.`,
      }
    }
    const text = await res.text().catch(() => '')
    if (text && /"ok"\s*:\s*false/i.test(text)) {
      return { ok: false, reason: 'Apps Script reported an error writing to the sheet.' }
    }
    return { ok: true }
  } catch (err) {
    clearTimeout(timer)
    return { ok: false, reason: err?.message || 'Webhook request failed' }
  }
}

async function dispatchSheetSync({ restaurant, action, orderRows = [], paymentRows = [] }) {
  const sheetId =
    extractGoogleSheetId(restaurant?.settings?.googleSheetsId) || DEFAULT_GOOGLE_SHEET_ID
  if (!sheetId) {
    return { ok: false, reason: 'Invalid Google Sheet link or ID.' }
  }

  const sa = parseServiceAccount()
  if (sa) {
    try {
      return await syncViaServiceAccount(sa, sheetId, orderRows, paymentRows)
    } catch (err) {
      return {
        ok: false,
        reason:
          err?.message?.includes('permission') || err?.message?.includes('403')
            ? `Google Sheet access denied. Set Share -> "Anyone with the link: Editor" (or share with ${sa.client_email}).`
            : err?.message || 'Google Sheets API sync failed',
      }
    }
  }

  const savedHook = String(restaurant?.settings?.googleSheetsWebhookUrl || '').trim()
  const envHook = String(process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim()
  const webhookUrl = isValidAppsScriptWebhookUrl(savedHook)
    ? savedHook
    : isValidAppsScriptWebhookUrl(envHook)
    ? envHook
    : ''

  if (!webhookUrl) {
    return {
      ok: false,
      reason: savedHook
        ? 'Invalid Apps Script URL saved in Bridge. Paste the deployed Web App URL (https://script.google.com/macros/s/.../exec) inside "1-Time Bridge" — not the Google Sheet link.'
        : '1-time Google connection needed: open "1-Time Bridge", copy the Apps Script into your Google Sheet → Extensions → Apps Script, deploy as Web App (Anyone), and paste the /exec URL.',
    }
  }

  if (action === 'upsertOrder') {
    return postToAppsScript(webhookUrl, { action: 'upsertOrder', sheetId, row: orderRows[0] })
  }
  if (action === 'upsertPayment') {
    return postToAppsScript(webhookUrl, {
      action: 'upsertPayment',
      sheetId,
      row: paymentRows[0],
    })
  }
  return postToAppsScript(webhookUrl, {
    action: 'bulkSync',
    sheetId,
    orderRows,
    paymentRows,
  })
}

export async function syncOrderToGoogleSheet(restaurantOrId, order, session = null) {
  try {
    const restaurant =
      restaurantOrId?.settings !== undefined
        ? restaurantOrId
        : await Restaurant.findById(restaurantOrId).select('settings').lean()

    if (!restaurant?.settings?.googleSheetsAutoSync) return

    const row = buildOrderSheetRow(order, session, restaurant)
    const result = await dispatchSheetSync({
      restaurant,
      action: 'upsertOrder',
      orderRows: [row],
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

export async function syncBillToGoogleSheet(restaurantOrId, bill) {
  try {
    const restaurant =
      restaurantOrId?.settings !== undefined
        ? restaurantOrId
        : await Restaurant.findById(restaurantOrId).select('settings').lean()

    if (!restaurant?.settings?.googleSheetsAutoSync) return

    const orderRow = buildBillOrderSheetRow(bill)
    const orderResult = await dispatchSheetSync({
      restaurant,
      action: 'upsertOrder',
      orderRows: [orderRow],
    })

    let paymentOk = false
    if (bill?.paymentStatus === 'paid') {
      const paymentRow = buildPaymentSheetRow({
        _id: bill.billNumber ? `BILL-${bill.billNumber}` : bill._id,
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
      })
      const paymentResult = await dispatchSheetSync({
        restaurant,
        action: 'upsertPayment',
        paymentRows: [paymentRow],
      })
      paymentOk = paymentResult.ok
    }

    if (orderResult.ok || paymentOk) {
      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $set: { 'settings.googleSheetsLastSyncedAt': new Date() } }
      )
    }
  } catch (err) {
    console.warn('[GoogleSheetsSync] Bill sync skipped:', err.message)
  }
}

export async function syncPaymentToGoogleSheet(restaurantOrId, session) {
  try {
    const restaurant =
      restaurantOrId?.settings !== undefined
        ? restaurantOrId
        : await Restaurant.findById(restaurantOrId).select('settings').lean()

    if (!restaurant?.settings?.googleSheetsAutoSync) return

    const row = buildPaymentSheetRow(session)
    const result = await dispatchSheetSync({
      restaurant,
      action: 'upsertPayment',
      paymentRows: [row],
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
  const orderRows = orders.map((ord) => {
    const sess = sessionsMap.get(ord.sessionId?.toString()) || null
    return buildOrderSheetRow(ord, sess, restaurant)
  })
  const paymentRows = sessions.map((sess) => buildPaymentSheetRow(sess))

  const result = await dispatchSheetSync({
    restaurant,
    action: 'bulkSync',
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
