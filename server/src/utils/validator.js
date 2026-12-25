export const validateLeadInput = ({ name, restaurantName, phone, email, city }) => {
  const errors = {}

  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.name = 'Name is required'
  }

  if (!restaurantName || typeof restaurantName !== 'string' || !restaurantName.trim()) {
    errors.restaurantName = 'Restaurant name is required'
  }

  const cleanedPhone = (phone || '').toString().replace(/\s/g, '').trim()
  if (!cleanedPhone) {
    errors.phone = 'Phone number is required'
  } else if (!/^[6-9][0-9]{9}$/.test(cleanedPhone)) {
    errors.phone = 'Phone must be a valid 10-digit Indian mobile number starting with 6-9'
  }

  const cleanedEmail = (email || '').toString().trim().toLowerCase()
  if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
    errors.email = 'Please enter a valid email address'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: (name || '').trim(),
      restaurantName: (restaurantName || '').trim(),
      phone: cleanedPhone,
      email: cleanedEmail,
      city: (city || '').trim(),
    },
  }
}
