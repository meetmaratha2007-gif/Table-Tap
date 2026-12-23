import { Restaurant } from '../models/Restaurant.js'
import { clearMenuCache } from '../utils/menuCache.js'
import {
  validateImageMagicBytes,
  processAndSaveLogoImage,
  processAndSaveBannerImage,
  deleteImageFiles,
} from '../utils/imageService.js'

const normalizeBanners = (raw) => {
  const arr = Array.isArray(raw) ? raw : []
  return [0, 1, 2].map((i) => String(arr[i] || '').trim())
}

const isValidBannerUrl = (val) => {
  if (!val) return true
  return (
    /^https:\/\/[^\s]+$/i.test(val) ||
    val.startsWith('/uploads/') ||
    val.startsWith('/landing/')
  )
}
import {
  DEFAULT_GOOGLE_SHEET_ID,
  extractGoogleSheetId,
  isValidAppsScriptWebhookUrl,
  getSheetsBridgeStatus,
} from '../utils/googleSheetsService.js'
import { getEmailServiceStatus } from '../utils/emailService.js'
import { isValidCoordinate } from '../utils/geo.js'

const serializeSettings = (restaurant) => {
  const sheetId = restaurant.settings?.googleSheetsId || DEFAULT_GOOGLE_SHEET_ID
  const bridge = getSheetsBridgeStatus()
  return {
    currency: restaurant.settings?.currency || 'INR',
    taxPercent: restaurant.settings?.taxPercent ?? 0,
    serviceChargePercent: restaurant.settings?.serviceChargePercent ?? 0,
    wifiName: restaurant.settings?.wifiName || '',
    wifiPassword: restaurant.settings?.wifiPassword || '',
    googleReviewUrl: restaurant.settings?.googleReviewUrl || '',
    upiId: restaurant.settings?.upiId || '',
    bankDetails: restaurant.settings?.bankDetails || '',
    brandColor: restaurant.settings?.brandColor || '#f97316',
    themeMode: restaurant.settings?.themeMode || 'light',
    banners: normalizeBanners(restaurant.settings?.banners),
    coupons: (restaurant.settings?.coupons || []).map((c) => ({
      code: c.code,
      type: c.type || 'percent',
      value: c.value,
      minOrder: c.minOrder || 0,
      isActive: c.isActive !== false,
    })),
    paymentModes: {
      upi: restaurant.settings?.paymentModes?.upi !== false,
      card: restaurant.settings?.paymentModes?.card !== false,
      cash: restaurant.settings?.paymentModes?.cash !== false,
      bankTransfer: restaurant.settings?.paymentModes?.bankTransfer !== false,
    },
    googleSheetsId: sheetId,
    googleSheetsUrl: `https://docs.google.com/spreadsheets/d/${sheetId}/edit`,
    googleSheetsWebhookUrl: restaurant.settings?.googleSheetsWebhookUrl || '',
    googleSheetsAutoSync: restaurant.settings?.googleSheetsAutoSync !== false,
    googleSheetsLastSyncedAt: restaurant.settings?.googleSheetsLastSyncedAt || null,
    googleSheetsBridgeReady: bridge.bridgeReady,
    googleSheetsServiceAccountEmail: bridge.serviceAccountEmail,
    offerWhatsappTemplate:
      restaurant.settings?.offerWhatsappTemplate ||
      'Hi {name}! Special offer from {cafe}: Use coupon *{coupon}* for *{discount}* on your next visit. See you soon!',
    offerCouponCode: restaurant.settings?.offerCouponCode || 'WELCOME20',
    birthdayWishTemplate:
      restaurant.settings?.birthdayWishTemplate ||
      'Happy Birthday {name}! Wishing you a wonderful year ahead from {cafe}. Celebrate with us & enjoy *{discount}* off using coupon *{coupon}*!',
    birthdayCouponCode: restaurant.settings?.birthdayCouponCode || 'BDAY25',
    geofenceEnabled: Boolean(restaurant.settings?.geofenceEnabled),
    latitude: restaurant.settings?.latitude ?? null,
    longitude: restaurant.settings?.longitude ?? null,
    allowedRadiusMeters: restaurant.settings?.allowedRadiusMeters ?? 150,
    emailServiceReady: getEmailServiceStatus().ready,
    emailServiceProvider: getEmailServiceStatus().provider,
  }
}

/**
 * @route   GET /api/restaurant/me
 * @desc    Get current user's restaurant details
 * @access  Any logged-in restaurant user (owner, manager, reception, staff)
 */
export const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    if (!restaurantId) {
      return res.status(403).json({ success: false, message: 'User is not associated with any restaurant' })
    }

    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const data = {
      id: restaurant._id,
      name: restaurant.name,
      slug: restaurant.slug,
      phone: restaurant.phone || '',
      email: restaurant.email || '',
      whatsappNumber: restaurant.whatsappNumber || '',
      city: restaurant.city || '',
      address: restaurant.address || '',
      logoUrl: restaurant.logoUrl || '',
      settings: serializeSettings(restaurant),
    }

    // Owner only can view plan info
    if (req.user.role === 'owner') {
      data.plan = {
        status: restaurant.plan?.status || 'pilot',
        pilotEndsAt: restaurant.plan?.pilotEndsAt,
      }
    }

    return res.status(200).json({
      success: true,
      restaurant: data,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/restaurant/me
 * @desc    Update restaurant details (owner only)
 * @access  Owner only
 */
export const updateMyRestaurant = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    if (!restaurantId) {
      return res.status(403).json({ success: false, message: 'User is not associated with any restaurant' })
    }

    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const {
      name,
      phone,
      email,
      whatsappNumber,
      city,
      address,
      logoUrl,
      taxPercent,
      serviceChargePercent,
      wifiName,
      wifiPassword,
      googleReviewUrl,
      upiId,
      bankDetails,
      brandColor,
      themeMode,
      banners,
      coupons,
      paymentModes,
      googleSheetsId,
      googleSheetsUrl,
      googleSheetsWebhookUrl,
      googleSheetsAutoSync,
      offerWhatsappTemplate,
      offerCouponCode,
      birthdayWishTemplate,
      birthdayCouponCode,
      geofenceEnabled,
      latitude,
      longitude,
      allowedRadiusMeters,
    } = req.body

    // 1. Validate name (1 to 80 chars)
    if (name !== undefined) {
      const trimmed = String(name).trim()
      if (!trimmed || trimmed.length > 80) {
        return res.status(400).json({
          success: false,
          message: 'Restaurant name must be between 1 and 80 characters',
        })
      }
      restaurant.name = trimmed
    }

    // 2. Validate phone (10-digit Indian mobile or empty)
    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim()
      if (trimmedPhone !== '' && !/^[6-9]\d{9}$/.test(trimmedPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone must be a valid 10-digit Indian mobile number (starting with 6-9) or empty',
        })
      }
      restaurant.phone = trimmedPhone
    }

    // 2b. Validate email & whatsappNumber
    if (email !== undefined) {
      const trimmedEmail = String(email).trim().toLowerCase()
      if (trimmedEmail !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Cafe email must be a valid email address or empty',
        })
      }
      restaurant.email = trimmedEmail
    }

    if (whatsappNumber !== undefined) {
      const cleanedWa = String(whatsappNumber).replace(/\D/g, '').slice(0, 15)
      if (String(whatsappNumber).trim() !== '' && cleanedWa.length < 10) {
        return res.status(400).json({
          success: false,
          message: 'WhatsApp number must have at least 10 digits or be empty',
        })
      }
      restaurant.whatsappNumber = cleanedWa
    }

    // 3. City and Address
    if (city !== undefined) {
      restaurant.city = String(city).trim()
    }
    if (address !== undefined) {
      restaurant.address = String(address).trim()
    }

    // 4. Logo URL (must be an https URL, local /uploads path, or empty)
    if (logoUrl !== undefined) {
      const trimmedLogo = String(logoUrl).trim()
      if (
        trimmedLogo !== '' &&
        !/^https:\/\/[^\s]+$/i.test(trimmedLogo) &&
        !trimmedLogo.startsWith('/uploads/')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Logo URL must be an https URL, uploaded image path, or empty',
        })
      }
      restaurant.logoUrl = trimmedLogo
    }

    // 5. Tax Percent (0 to 28)
    if (taxPercent !== undefined) {
      const taxNum = Number(taxPercent)
      if (isNaN(taxNum) || taxNum < 0 || taxNum > 28) {
        return res.status(400).json({
          success: false,
          message: 'taxPercent must be between 0 and 28',
        })
      }
      restaurant.settings.taxPercent = taxNum
    }

    // 6. Service Charge Percent (0 to 20)
    if (serviceChargePercent !== undefined) {
      const scNum = Number(serviceChargePercent)
      if (isNaN(scNum) || scNum < 0 || scNum > 20) {
        return res.status(400).json({
          success: false,
          message: 'serviceChargePercent must be between 0 and 20',
        })
      }
      restaurant.settings.serviceChargePercent = scNum
    }

    // 7. Guest WiFi, Google Review, & Pay at Table Details
    if (wifiName !== undefined) {
      restaurant.settings.wifiName = String(wifiName).trim().slice(0, 60)
    }
    if (wifiPassword !== undefined) {
      restaurant.settings.wifiPassword = String(wifiPassword).trim().slice(0, 60)
    }
    if (googleReviewUrl !== undefined) {
      const trimmedReview = String(googleReviewUrl).trim().slice(0, 300)
      if (trimmedReview !== '' && !/^https?:\/\/[^\s]+$/i.test(trimmedReview)) {
        return res.status(400).json({
          success: false,
          message: 'Google review URL must start with http:// or https://',
        })
      }
      restaurant.settings.googleReviewUrl = trimmedReview
    }
    if (upiId !== undefined) {
      restaurant.settings.upiId = String(upiId).trim().slice(0, 100)
    }
    if (bankDetails !== undefined) {
      restaurant.settings.bankDetails = String(bankDetails).trim().slice(0, 300)
    }

    // 8. Brand Color & Theme Mode
    if (brandColor !== undefined) {
      const trimmedColor = String(brandColor).trim()
      if (!/^#[0-9a-fA-F]{6}$/.test(trimmedColor)) {
        return res.status(400).json({
          success: false,
          message: 'brandColor must be a 6-digit hex color (e.g. #f97316)',
        })
      }
      restaurant.settings.brandColor = trimmedColor
    }

    if (themeMode !== undefined) {
      if (themeMode !== 'light' && themeMode !== 'dark') {
        return res.status(400).json({
          success: false,
          message: 'themeMode must be light or dark',
        })
      }
      restaurant.settings.themeMode = themeMode
    }

    // 8b. Order Location Geofence (100–150m radius check)
    if (geofenceEnabled !== undefined) {
      restaurant.settings.geofenceEnabled = Boolean(geofenceEnabled)
    }
    if (latitude !== undefined || longitude !== undefined) {
      const clearLat = latitude === null || latitude === ''
      const clearLng = longitude === null || longitude === ''
      if (clearLat && clearLng) {
        restaurant.settings.latitude = null
        restaurant.settings.longitude = null
      } else {
        const nextLat = latitude !== undefined ? Number(latitude) : restaurant.settings.latitude
        const nextLng = longitude !== undefined ? Number(longitude) : restaurant.settings.longitude
        if (!isValidCoordinate(nextLat, nextLng)) {
          return res.status(400).json({
            success: false,
            message: 'Please enter valid latitude (-90 to 90) and longitude (-180 to 180).',
          })
        }
        restaurant.settings.latitude = Number(nextLat.toFixed(6))
        restaurant.settings.longitude = Number(nextLng.toFixed(6))
      }
    }
    if (allowedRadiusMeters !== undefined) {
      const rNum = Number(allowedRadiusMeters)
      if (!Number.isFinite(rNum) || rNum < 30 || rNum > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Allowed radius must be between 30 and 1000 meters.',
        })
      }
      restaurant.settings.allowedRadiusMeters = Math.round(rNum)
    }

    // 8b. Customer ordering screen banner images (up to 3 slots)
    if (banners !== undefined) {
      if (!Array.isArray(banners) || banners.length > 3) {
        return res.status(400).json({
          success: false,
          message: 'banners must be an array of up to 3 image URLs',
        })
      }
      const cleanedBanners = normalizeBanners(banners)
      for (let i = 0; i < cleanedBanners.length; i++) {
        if (!isValidBannerUrl(cleanedBanners[i])) {
          return res.status(400).json({
            success: false,
            message: `Banner ${i + 1} URL must start with https://, /uploads/, or be empty`,
          })
        }
      }
      restaurant.settings.banners = cleanedBanners
    }

    // 9. Discount Coupons
    if (coupons !== undefined) {
      if (!Array.isArray(coupons) || coupons.length > 20) {
        return res.status(400).json({
          success: false,
          message: 'coupons must be an array (max 20)',
        })
      }
      const seenCodes = new Set()
      const cleanCoupons = []
      for (const c of coupons) {
        const code = String(c?.code || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '')
          .slice(0, 24)
        if (!code) continue
        if (seenCodes.has(code)) continue
        seenCodes.add(code)
        const type = c?.type === 'flat' ? 'flat' : 'percent'
        const rawVal = Number(c?.value)
        const value =
          type === 'percent'
            ? Math.max(1, Math.min(90, isNaN(rawVal) ? 10 : rawVal))
            : Math.max(1, Math.min(10000, isNaN(rawVal) ? 50 : rawVal))
        const minOrder = Math.max(0, Number(c?.minOrder) || 0)
        cleanCoupons.push({
          code,
          type,
          value,
          minOrder,
          isActive: c?.isActive !== false,
        })
      }
      restaurant.settings.coupons = cleanCoupons
    }

    // 10. Payment Modes
    if (paymentModes !== undefined && typeof paymentModes === 'object') {
      restaurant.settings.paymentModes = {
        upi: paymentModes.upi !== false,
        card: paymentModes.card !== false,
        cash: paymentModes.cash !== false,
        bankTransfer: paymentModes.bankTransfer !== false,
      }
    }

    // 11. Google Sheets Sync Config (accepts full Google Sheet URL or raw ID)
    const sheetInput = googleSheetsUrl !== undefined ? googleSheetsUrl : googleSheetsId
    if (sheetInput !== undefined) {
      const rawSheet = String(sheetInput).trim()
      if (rawSheet === '') {
        restaurant.settings.googleSheetsId = DEFAULT_GOOGLE_SHEET_ID
      } else {
        const extractedId = extractGoogleSheetId(rawSheet)
        if (!extractedId) {
          return res.status(400).json({
            success: false,
            message:
              'Please paste a valid Google Sheet link (https://docs.google.com/spreadsheets/d/...)',
          })
        }
        restaurant.settings.googleSheetsId = extractedId.slice(0, 120)
      }
    }
    if (googleSheetsWebhookUrl !== undefined) {
      const trimmedHook = String(googleSheetsWebhookUrl).trim().slice(0, 400)
      if (trimmedHook !== '' && !isValidAppsScriptWebhookUrl(trimmedHook)) {
        return res.status(400).json({
          success: false,
          message:
            'In "Master Apps Script Web App URL", paste the deployed Web App URL (https://script.google.com/macros/s/.../exec) — NOT the Google Sheet link.',
        })
      }
      restaurant.settings.googleSheetsWebhookUrl = trimmedHook
    }
    if (googleSheetsAutoSync !== undefined) {
      restaurant.settings.googleSheetsAutoSync = Boolean(googleSheetsAutoSync)
    }

    // 12. WhatsApp Offer & Birthday Wish Templates / Coupons
    if (offerWhatsappTemplate !== undefined) {
      restaurant.settings.offerWhatsappTemplate = String(offerWhatsappTemplate).trim().slice(0, 500)
    }
    if (offerCouponCode !== undefined) {
      restaurant.settings.offerCouponCode = String(offerCouponCode)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24)
    }
    if (birthdayWishTemplate !== undefined) {
      restaurant.settings.birthdayWishTemplate = String(birthdayWishTemplate).trim().slice(0, 500)
    }
    if (birthdayCouponCode !== undefined) {
      restaurant.settings.birthdayCouponCode = String(birthdayCouponCode)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24)
    }

    // Note: Never allow changing slug, plan, isActive, or anything else.
    // They are not read from req.body and remain completely untouched.

    await restaurant.save()

    // Clear public menu cache so customer bill previews reflect new tax/charges
    clearMenuCache(restaurant._id, restaurant.slug)

    const responseData = {
      id: restaurant._id,
      name: restaurant.name,
      slug: restaurant.slug,
      phone: restaurant.phone,
      email: restaurant.email || '',
      whatsappNumber: restaurant.whatsappNumber || '',
      city: restaurant.city,
      address: restaurant.address,
      logoUrl: restaurant.logoUrl,
      settings: serializeSettings(restaurant),
      plan: {
        status: restaurant.plan?.status || 'pilot',
        pilotEndsAt: restaurant.plan?.pilotEndsAt,
      },
    }

    return res.status(200).json({
      success: true,
      message: 'Restaurant settings updated successfully',
      restaurant: responseData,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/restaurant/me/logo
 * @desc    Upload custom restaurant logo image
 * @access  Owner only
 */
export const uploadRestaurantLogo = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Logo image file is required' })
    }

    const detectedType = validateImageMagicBytes(req.file.buffer)
    if (!detectedType) {
      return res.status(400).json({
        success: false,
        message: 'Only JPEG, PNG, and WebP images are supported',
      })
    }

    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const oldLogo = restaurant.logoUrl
    const newLogoUrl = await processAndSaveLogoImage(req.file.buffer, restaurant._id)
    restaurant.logoUrl = newLogoUrl
    await restaurant.save()

    if (oldLogo && oldLogo.startsWith('/uploads/')) {
      deleteImageFiles(oldLogo)
    }

    clearMenuCache(restaurant._id, restaurant.slug)

    return res.status(200).json({
      success: true,
      logoUrl: newLogoUrl,
      message: 'Logo updated successfully',
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/restaurant/me/logo
 * @desc    Remove restaurant logo
 * @access  Owner only
 */
export const deleteRestaurantLogo = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const restaurant = await Restaurant.findById(restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const oldLogo = restaurant.logoUrl
    restaurant.logoUrl = ''
    await restaurant.save()

    if (oldLogo && oldLogo.startsWith('/uploads/')) {
      deleteImageFiles(oldLogo)
    }

    clearMenuCache(restaurant._id, restaurant.slug)

    return res.status(200).json({
      success: true,
      logoUrl: '',
      message: 'Logo removed',
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/restaurant/me/banners/:index
 * @desc    Upload one of the 3 customer ordering screen banner images (index 0-2)
 * @access  Owner only
 */
export const uploadRestaurantBanner = async (req, res, next) => {
  try {
    const idx = Number.parseInt(req.params.index, 10)
    if (!Number.isInteger(idx) || idx < 0 || idx > 2) {
      return res.status(400).json({ success: false, message: 'Banner index must be 0, 1, or 2' })
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Banner image file is required' })
    }

    const detectedType = validateImageMagicBytes(req.file.buffer)
    if (!detectedType) {
      return res.status(400).json({
        success: false,
        message: 'Only JPEG, PNG, and WebP images are supported',
      })
    }

    const restaurant = await Restaurant.findById(req.user.restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const current = normalizeBanners(restaurant.settings?.banners)
    const oldBanner = current[idx]
    const newBannerUrl = await processAndSaveBannerImage(req.file.buffer, restaurant._id)
    current[idx] = newBannerUrl
    restaurant.settings.banners = current
    restaurant.markModified('settings.banners')
    await restaurant.save()

    if (oldBanner && oldBanner.startsWith('/uploads/')) {
      deleteImageFiles(oldBanner)
    }

    clearMenuCache(restaurant._id, restaurant.slug)

    return res.status(200).json({
      success: true,
      index: idx,
      bannerUrl: newBannerUrl,
      banners: current,
      message: `Banner ${idx + 1} updated successfully`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/restaurant/me/banners/:index
 * @desc    Reset one of the 3 customer ordering screen banner images back to default
 * @access  Owner only
 */
export const deleteRestaurantBanner = async (req, res, next) => {
  try {
    const idx = Number.parseInt(req.params.index, 10)
    if (!Number.isInteger(idx) || idx < 0 || idx > 2) {
      return res.status(400).json({ success: false, message: 'Banner index must be 0, 1, or 2' })
    }

    const restaurant = await Restaurant.findById(req.user.restaurantId)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const current = normalizeBanners(restaurant.settings?.banners)
    const oldBanner = current[idx]
    current[idx] = ''
    restaurant.settings.banners = current
    restaurant.markModified('settings.banners')
    await restaurant.save()

    if (oldBanner && oldBanner.startsWith('/uploads/')) {
      deleteImageFiles(oldBanner)
    }

    clearMenuCache(restaurant._id, restaurant.slug)

    return res.status(200).json({
      success: true,
      index: idx,
      banners: current,
      message: `Banner ${idx + 1} reset to default`,
    })
  } catch (error) {
    next(error)
  }
}
