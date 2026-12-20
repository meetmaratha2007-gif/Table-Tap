import api from './api'

/**
 * Fetch public menu for customer QR landing page
 * @param {string} slug - Restaurant slug (e.g. "demo-cafe")
 * @param {string|number} [tableNumber] - Table number from URL query
 * @param {string} [k] - QR security token from query param
 */
export const fetchPublicMenu = async (slug, tableNumber, k) => {
  const params = {}
  if (tableNumber !== undefined && tableNumber !== null && tableNumber !== '') {
    params.table = tableNumber
  }
  if (k) {
    params.k = k
  }

  const response = await api.get(`/api/public/${encodeURIComponent(slug)}/menu`, { params })
  return response.data
}
