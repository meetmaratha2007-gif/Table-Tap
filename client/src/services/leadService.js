import api from './api'

/**
 * Submit a lead / demo request
 * @param {Object} leadData
 * @param {string} leadData.name - Owner's name
 * @param {string} leadData.restaurantName - Name of restaurant
 * @param {string} leadData.phone - 10-digit mobile number
 * @param {string} [leadData.city] - City (optional)
 * @param {string} [leadData.source] - Lead source (e.g. 'landing')
 */
export const submitLead = async leadData => {
  const response = await api.post('/api/leads', leadData)
  return response.data
}
