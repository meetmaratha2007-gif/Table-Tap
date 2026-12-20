import mongoose from 'mongoose'
import { Customer, parseBirthdayInput } from '../models/Customer.js'
import { Restaurant } from '../models/Restaurant.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const getKolkataTodayMonthDay = () => {
  const k = new Date(Date.now() + KOLKATA_OFFSET_MS)
  return { month: k.getUTCMonth() + 1, day: k.getUTCDate() }
}

const formatBirthdayLabel = (birthMonth, birthDay) => {
  if (!birthMonth || !birthDay) return ''
  const mon = MONTH_NAMES[birthMonth - 1] || ''
  return `${String(birthDay).padStart(2, '0')} ${mon}`.trim()
}

const getInitials = (name = '') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'G'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * @route   GET /api/guests
 * @desc    List repeat customer profiles with Mostly Visiting, Lapsed & Birthday segmentation
 * @access  Private (Owner, Manager, Reception)
 */
export const getGuests = async (req, res, next) => {
  try {
    const restaurantId = req.tenantRestaurantId
    if (!restaurantId) {
      return res.status(400).json({ success: false, message: 'Restaurant context required' })
    }

    const segment = String(req.query.segment || 'all').toLowerCase()
    const search = String(req.query.q || '').trim().toLowerCase()
    const lapsedDays = Math.max(1, parseInt(req.query.lapsedDays, 10) || 14)
    const frequentMinVisits = Math.max(2, parseInt(req.query.frequentMinVisits, 10) || 3)

    const [restaurant, allDocs] = await Promise.all([
      Restaurant.findById(restaurantId).select('name slug settings').lean(),
      Customer.find({ restaurantId }).sort({ lastVisitAt: -1 }).lean(),
    ])

    const { month: todayMonth, day: todayDay } = getKolkataTodayMonthDay()
    const now = Date.now()
    const mapped = allDocs.map((g) => {
      const lastVisitMs = g.lastVisitAt ? new Date(g.lastVisitAt).getTime() : now
      const daysSinceLastVisit = Math.max(0, Math.floor((now - lastVisitMs) / MS_PER_DAY))
      const isLapsed = daysSinceLastVisit >= lapsedDays
      const isFrequent = (g.visitCount || 1) >= frequentMinVisits
      const hasBirthday = Boolean(g.birthMonth && g.birthDay)
      const isBirthdayToday =
        hasBirthday && g.birthMonth === todayMonth && g.birthDay === todayDay

      return {
        id: g._id.toString(),
        name: g.name || 'Guest',
        phone: g.phone,
        initials: getInitials(g.name || 'Guest'),
        avatarColor: g.avatarColor || '#ea580c',
        visitCount: g.visitCount || 1,
        totalOrders: g.totalOrders || 0,
        totalSpent: Number(((g.totalSpentPaise || 0) / 100).toFixed(0)),
        firstVisitAt: g.firstVisitAt,
        lastVisitAt: g.lastVisitAt,
        lastTableNumber: g.lastTableNumber || '',
        daysSinceLastVisit,
        isFrequent,
        isLapsed,
        birthDate: g.birthDate || '',
        birthMonth: g.birthMonth || null,
        birthDay: g.birthDay || null,
        birthdayDisplay: formatBirthdayLabel(g.birthMonth, g.birthDay),
        isBirthdayToday,
      }
    })

    const summary = {
      total: mapped.length,
      frequentCount: mapped.filter((g) => g.isFrequent).length,
      lapsedCount: mapped.filter((g) => g.isLapsed).length,
      birthdayTodayCount: mapped.filter((g) => g.isBirthdayToday).length,
      birthdaySavedCount: mapped.filter((g) => Boolean(g.birthMonth && g.birthDay)).length,
      lapsedDays,
      frequentMinVisits,
    }

    let filtered = mapped
    if (segment === 'frequent') {
      filtered = mapped
        .filter((g) => g.isFrequent)
        .sort((a, b) => b.visitCount - a.visitCount || new Date(b.lastVisitAt) - new Date(a.lastVisitAt))
    } else if (segment === 'lapsed') {
      filtered = mapped
        .filter((g) => g.isLapsed)
        .sort((a, b) => b.visitCount - a.visitCount || b.daysSinceLastVisit - a.daysSinceLastVisit)
    } else if (segment === 'birthday') {
      filtered = mapped
        .filter((g) => Boolean(g.birthMonth && g.birthDay))
        .sort((a, b) => Number(b.isBirthdayToday) - Number(a.isBirthdayToday) || a.birthMonth - b.birthMonth || a.birthDay - b.birthDay)
    }

    if (search) {
      filtered = filtered.filter(
        (g) =>
          g.name.toLowerCase().includes(search) ||
          g.phone.toLowerCase().includes(search)
      )
    }

    const s = restaurant?.settings || {}
    return res.status(200).json({
      success: true,
      restaurantName: restaurant?.name || 'Restaurant',
      offerSettings: {
        offerWhatsappTemplate:
          s.offerWhatsappTemplate ||
          'Hi {name}! Special offer from {cafe}: Use coupon *{coupon}* for *{discount}* on your next visit. See you soon!',
        offerCouponCode: s.offerCouponCode || 'WELCOME20',
        birthdayWishTemplate:
          s.birthdayWishTemplate ||
          'Happy Birthday {name}! Wishing you a wonderful year ahead from {cafe}. Celebrate with us & enjoy *{discount}* off using coupon *{coupon}*!',
        birthdayCouponCode: s.birthdayCouponCode || 'BDAY25',
        coupons: (s.coupons || []).map((c) => ({
          code: c.code,
          type: c.type || 'percent',
          value: c.value,
          minOrder: c.minOrder || 0,
          isActive: c.isActive !== false,
        })),
      },
      summary,
      guests: filtered,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/guests/:id
 * @desc    Update guest birthday (birthDate YYYY-MM-DD or empty to clear)
 * @access  Private (Owner, Manager, Reception)
 */
export const updateGuestBirthday = async (req, res, next) => {
  try {
    const restaurantId = req.tenantRestaurantId
    const { id } = req.params
    const { birthDate } = req.body || {}

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid guest ID' })
    }

    const guest = await Customer.findOne({ _id: id, restaurantId })
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found' })
    }

    const raw = String(birthDate || '').trim()
    if (!raw) {
      guest.birthDate = ''
      guest.birthMonth = null
      guest.birthDay = null
    } else {
      const parsed = parseBirthdayInput(raw)
      if (!parsed) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid birthday date',
        })
      }
      guest.birthDate = parsed.birthDate
      guest.birthMonth = parsed.birthMonth
      guest.birthDay = parsed.birthDay
    }

    await guest.save()

    const { month: todayMonth, day: todayDay } = getKolkataTodayMonthDay()
    return res.status(200).json({
      success: true,
      guest: {
        id: guest._id.toString(),
        birthDate: guest.birthDate,
        birthMonth: guest.birthMonth,
        birthDay: guest.birthDay,
        birthdayDisplay: formatBirthdayLabel(guest.birthMonth, guest.birthDay),
        isBirthdayToday:
          Boolean(guest.birthMonth && guest.birthDay) &&
          guest.birthMonth === todayMonth &&
          guest.birthDay === todayDay,
      },
    })
  } catch (error) {
    next(error)
  }
}
