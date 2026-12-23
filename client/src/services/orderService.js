import api from './api'

/**
 * Place a customer table order
 * @param {object} orderData
 * @param {string} orderData.slug - Restaurant slug
 * @param {string} orderData.tableNumber - Table number
 * @param {string} orderData.idempotencyKey - UUID key (kept constant on retries)
 * @param {Array} orderData.items - [{ menuItemId, quantity, spiceLevel, extras, notes }]
 * @param {string} [orderData.note] - Order note
 * @param {string} [orderData.customerName] - Customer name
 * @param {string} [orderData.customerPhone] - Customer phone
 * @param {string} [orderData.sessionToken] - Session token from previous orders
 */
export const placeOrder = async ({
  slug,
  tableNumber,
  idempotencyKey,
  items,
  note,
  customerName,
  customerPhone,
  customerBirthday,
  sessionToken,
  qrToken,
  couponCode,
  customerLocation,
}) => {
  // Security principle: send ONLY ids, quantities, spice levels, extra names, notes
  // NEVER send prices or totals to the server
  const sanitizedItems = (items || []).map((it) => ({
    menuItemId: it.menuItemId || it.id,
    quantity: Math.max(1, Math.min(20, parseInt(it.quantity, 10) || 1)),
    selectedSize: it.selectedSize || undefined,
    spiceLevel: it.spiceLevel || undefined,
    extras: Array.isArray(it.extras) ? it.extras : [],
    selectedDeals: Array.isArray(it.selectedDeals) ? it.selectedDeals : [],
    allergyNote: typeof it.allergyNote === 'string' ? it.allergyNote.slice(0, 160).trim() : '',
    notes: typeof it.notes === 'string' ? it.notes.slice(0, 200).trim() : '',
  }))

  const payload = {
    tableNumber: String(tableNumber),
    idempotencyKey,
    items: sanitizedItems,
    note: typeof note === 'string' ? note.slice(0, 300).trim() : '',
    customerName: typeof customerName === 'string' ? customerName.slice(0, 60).trim() : '',
    customerPhone: typeof customerPhone === 'string' ? customerPhone.trim() : '',
    customerBirthday: typeof customerBirthday === 'string' ? customerBirthday.trim() : undefined,
    sessionToken: sessionToken || undefined,
    qrToken: qrToken || undefined,
    couponCode: typeof couponCode === 'string' && couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
    customerLocation: customerLocation || undefined,
  }

  const response = await api.post(`/api/public/${encodeURIComponent(slug)}/orders`, payload)
  return response.data
}

/**
 * Fetch status of orders in the current table session
 * @param {string} slug
 * @param {string|number} tableNumber
 * @param {string} sessionToken
 */
export const fetchOrderStatus = async (slug, tableNumber, sessionToken) => {
  if (!slug || !tableNumber || !sessionToken) return null

  const response = await api.get(`/api/public/${encodeURIComponent(slug)}/orders/status`, {
    params: {
      table: tableNumber,
      token: sessionToken,
    },
  })
  return response.data
}
