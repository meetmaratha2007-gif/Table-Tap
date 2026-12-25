import crypto from 'crypto'
import mongoose from 'mongoose'
import { Restaurant } from '../models/Restaurant.js'
import { User } from '../models/User.js'
import { Order } from '../models/Order.js'
import { Table } from '../models/Table.js'
import { TableSession } from '../models/TableSession.js'
import { MenuItem } from '../models/MenuItem.js'
import { Category } from '../models/Category.js'
import { Customer } from '../models/Customer.js'
import { ServiceRequest } from '../models/ServiceRequest.js'
import { Lead } from '../models/Lead.js'
import { sendEmail, getEmailServiceStatus } from '../utils/emailService.js'

const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const generateSlug = (name) => {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

const getKolkataDayKey = (date) => {
  const shifted = new Date(new Date(date).getTime() + KOLKATA_OFFSET_MS)
  return shifted.toISOString().slice(0, 10)
}

const getKolkataDayStartUtc = (daysAgo = 0) => {
  const nowShifted = new Date(Date.now() + KOLKATA_OFFSET_MS)
  const utcMidnightShifted = Date.UTC(
    nowShifted.getUTCFullYear(),
    nowShifted.getUTCMonth(),
    nowShifted.getUTCDate() - daysAgo
  )
  return new Date(utcMidnightShifted - KOLKATA_OFFSET_MS)
}

const generateTempPassword = () => {
  return crypto.randomBytes(6).toString('base64url').slice(0, 10) + 'A1!'
}

const computeEffectivePlanStatus = (restaurant) => {
  if (!restaurant.isActive) return 'suspended'
  const status = restaurant.plan?.status || 'pilot'
  if (status === 'pilot' && restaurant.plan?.pilotEndsAt) {
    if (new Date(restaurant.plan.pilotEndsAt).getTime() < Date.now()) {
      return 'expired'
    }
  }
  return status
}

/**
 * @route   GET /api/superadmin/overview
 * @desc    Dynamic platform-wide KPIs, 7-day trend, alerts & recent activity
 * @access  Superadmin only
 */
export const getPlatformOverview = async (req, res, next) => {
  try {
    const now = new Date()
    const todayStart = getKolkataDayStartUtc(0)
    const sevenDaysStart = getKolkataDayStartUtc(6)
    const thirtyDaysStart = getKolkataDayStartUtc(29)
    const expiringCutoff = new Date(now.getTime() + 7 * DAY_MS)

    const [
      restaurants,
      totalTables,
      totalMenuItems,
      totalStaff,
      totalOrders,
      ordersToday,
      orders30d,
      revenueAllAgg,
      revenueTodayAgg,
      revenue30dAgg,
      dailyOrdersAgg,
      dailyRevenueAgg,
      leadsCount,
      newLeadsCount,
    ] = await Promise.all([
      Restaurant.find()
        .select('name slug city phone isActive plan createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      Table.countDocuments(),
      MenuItem.countDocuments(),
      User.countDocuments({ role: { $ne: 'superadmin' } }),
      Order.countDocuments({ status: { $ne: 'cancelled' } }),
      Order.countDocuments({ status: { $ne: 'cancelled' }, createdAt: { $gte: todayStart } }),
      Order.countDocuments({ status: { $ne: 'cancelled' }, createdAt: { $gte: thirtyDaysStart } }),
      TableSession.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      TableSession.aggregate([
        { $match: { paymentStatus: 'paid', paidAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      TableSession.aggregate([
        { $match: { paymentStatus: 'paid', paidAt: { $gte: thirtyDaysStart } } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      Order.find({ status: { $ne: 'cancelled' }, createdAt: { $gte: sevenDaysStart } })
        .select('createdAt')
        .lean(),
      TableSession.find({ paymentStatus: 'paid', paidAt: { $gte: sevenDaysStart } })
        .select('paidAt total')
        .lean(),
      Lead.countDocuments(),
      Lead.countDocuments({ status: 'new' }),
    ])

    let activeCount = 0
    let pilotCount = 0
    let expiredCount = 0
    let suspendedCount = 0
    const expiringAlerts = []

    for (const r of restaurants) {
      const effective = computeEffectivePlanStatus(r)
      if (effective === 'suspended') suspendedCount += 1
      else if (effective === 'expired') expiredCount += 1
      else if (effective === 'active') activeCount += 1
      else pilotCount += 1

      const endDate = r.plan?.pilotEndsAt ? new Date(r.plan.pilotEndsAt) : null
      if (
        r.isActive &&
        (effective === 'expired' ||
          (effective === 'pilot' && endDate && endDate.getTime() <= expiringCutoff.getTime()))
      ) {
        const daysLeft = endDate
          ? Math.ceil((endDate.getTime() - now.getTime()) / DAY_MS)
          : 0
        expiringAlerts.push({
          id: r._id,
          name: r.name,
          slug: r.slug,
          city: r.city || '',
          status: effective,
          pilotEndsAt: r.plan?.pilotEndsAt || null,
          daysLeft,
        })
      }
    }

    expiringAlerts.sort((a, b) => a.daysLeft - b.daysLeft)

    // Build 7-day daily trend series
    const seriesMap = {}
    const dailySeries = []
    for (let i = 6; i >= 0; i--) {
      const dateStr = getKolkataDayKey(getKolkataDayStartUtc(i))
      const entry = { date: dateStr, orders: 0, revenue: 0 }
      seriesMap[dateStr] = entry
      dailySeries.push(entry)
    }
    for (const o of dailyOrdersAgg) {
      const key = getKolkataDayKey(o.createdAt)
      if (seriesMap[key]) seriesMap[key].orders += 1
    }
    for (const s of dailyRevenueAgg) {
      const key = getKolkataDayKey(s.paidAt || s.updatedAt)
      if (seriesMap[key]) {
        seriesMap[key].revenue = Number((seriesMap[key].revenue + (Number(s.total) || 0)).toFixed(2))
      }
    }

    return res.status(200).json({
      success: true,
      overview: {
        totalRestaurants: restaurants.length,
        activeCount,
        pilotCount,
        expiredCount,
        suspendedCount,
        totalOrders,
        ordersToday,
        orders30d,
        totalRevenue: Number((revenueAllAgg[0]?.total || 0).toFixed(2)),
        paidBillsCount: revenueAllAgg[0]?.count || 0,
        revenueToday: Number((revenueTodayAgg[0]?.total || 0).toFixed(2)),
        revenue30d: Number((revenue30dAgg[0]?.total || 0).toFixed(2)),
        totalTables,
        totalMenuItems,
        totalStaff,
        leadsCount,
        newLeadsCount,
        dailySeries,
        expiringAlerts,
        recentRestaurants: restaurants.slice(0, 6).map((r) => ({
          id: r._id,
          name: r.name,
          slug: r.slug,
          city: r.city || '',
          effectiveStatus: computeEffectivePlanStatus(r),
          createdAt: r.createdAt,
        })),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/superadmin/restaurants
 * @desc    Create a new restaurant with customizable pilot/plan + owner user
 * @access  Superadmin only
 */
export const createRestaurantWithOwner = async (req, res, next) => {
  try {
    const {
      name,
      slug: customSlug,
      phone,
      email,
      whatsappNumber,
      city,
      address,
      logoUrl,
      planStatus = 'pilot',
      pilotDays = 30,
      taxPercent = 0,
      serviceChargePercent = 0,
      ownerName,
      ownerEmail,
      ownerPhone,
      ownerPassword,
      leadId,
    } = req.body

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant name is required' })
    }
    if (!ownerName || !String(ownerName).trim()) {
      return res.status(400).json({ success: false, message: 'Owner name is required' })
    }
    if (!ownerEmail || !String(ownerEmail).trim()) {
      return res.status(400).json({ success: false, message: 'Owner email is required' })
    }

    let slug = generateSlug(customSlug || `${name} ${city || ''}`)
    if (!slug) {
      slug = `restaurant-${Date.now().toString(36)}`
    }

    const existingSlug = await Restaurant.findOne({ slug })
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`
    }

    const normalizedOwnerEmail = String(ownerEmail).toLowerCase().trim()
    const existingUser = await User.findOne({ email: normalizedOwnerEmail })
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: `A user with email '${normalizedOwnerEmail}' already exists`,
      })
    }

    const safePlanStatus = ['pilot', 'active', 'expired'].includes(planStatus)
      ? planStatus
      : 'pilot'
    const safePilotDays = Math.max(1, Math.min(365, Number(pilotDays) || 30))
    const pilotEndsAt = new Date(Date.now() + safePilotDays * DAY_MS)

    const restaurant = await Restaurant.create({
      name: String(name).trim(),
      slug,
      phone: String(phone || '').trim(),
      email: String(email || '').trim().toLowerCase(),
      whatsappNumber: String(whatsappNumber || '').replace(/\D/g, '').slice(0, 15),
      city: String(city || '').trim(),
      address: String(address || '').trim(),
      logoUrl: String(logoUrl || '').trim(),
      isActive: true,
      plan: {
        status: safePlanStatus,
        pilotEndsAt,
      },
      settings: {
        currency: 'INR',
        taxPercent: Math.max(0, Math.min(28, Number(taxPercent) || 0)),
        serviceChargePercent: Math.max(0, Math.min(20, Number(serviceChargePercent) || 0)),
      },
    })

    const plainPassword =
      ownerPassword && String(ownerPassword).length >= 8
        ? String(ownerPassword)
        : generateTempPassword()

    const passwordHash = await User.hashPassword(plainPassword)

    const owner = await User.create({
      restaurantId: restaurant._id,
      name: String(ownerName).trim(),
      email: normalizedOwnerEmail,
      phone: String(ownerPhone || phone || '').trim(),
      passwordHash,
      role: 'owner',
      isActive: true,
    })

    if (leadId && mongoose.Types.ObjectId.isValid(leadId)) {
      await Lead.updateOne({ _id: leadId }, { $set: { status: 'pilot' } }).catch(() => {})
    }

    // Auto-email login credentials to owner (non-blocking)
    let credentialsEmailSent = false
    if (normalizedOwnerEmail && getEmailServiceStatus().ready) {
      const loginUrl = `${process.env.FRONTEND_URL || 'https://khanape.in'}/admin/login`
      const safeName = String(ownerName).trim()
      const safeRestName = String(restaurant.name).trim()
      try {
        await sendEmail({
          to: normalizedOwnerEmail,
          subject: `Welcome to KhanaPe — Your Admin Login for ${safeRestName}`,
          html: `<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#f4f4f5;padding:24px 12px;margin:0;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7;">
    <div style="background:#0B1230;padding:24px;text-align:center;color:#ffffff;">
      <h1 style="margin:0;font-size:22px;font-weight:800;">Welcome to KhanaPe<span style="color:#FF981A;">.in</span></h1>
      <p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">Your restaurant account is live!</p>
    </div>
    <div style="padding:24px;color:#111827;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi <strong>${safeName}</strong>,</p>
      <p style="margin:0 0 16px;">Your cafe <strong>${safeRestName}</strong> has been onboarded on KhanaPe. Use these credentials to sign in to your Admin Panel:</p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;">
        <div style="margin-bottom:8px;"><strong>Login URL:</strong> <a href="${loginUrl}" style="color:#1B42F5;">${loginUrl}</a></div>
        <div style="margin-bottom:8px;"><strong>Email:</strong> ${normalizedOwnerEmail}</div>
        <div><strong>Temporary Password:</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;font-weight:700;">${plainPassword}</code></div>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;">Please change your password after your first login from <strong>My Account → Security</strong>.</p>
    </div>
  </div>
</body></html>`,
        })
        credentialsEmailSent = true
      } catch (mailErr) {
        console.warn('[Onboarding] Credentials email skipped:', mailErr.message)
      }
    }

    return res.status(201).json({
      success: true,
      message: credentialsEmailSent
        ? 'Restaurant created and login credentials emailed to owner!'
        : 'Restaurant and owner account created successfully',
      credentialsEmailSent,
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        slug: restaurant.slug,
        phone: restaurant.phone,
        city: restaurant.city,
        address: restaurant.address,
        plan: restaurant.plan,
        isActive: restaurant.isActive,
        effectiveStatus: computeEffectivePlanStatus(restaurant),
        createdAt: restaurant.createdAt,
      },
      owner: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        role: owner.role,
      },
      temporaryPassword: plainPassword,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/superadmin/restaurants
 * @desc    List all restaurants enriched with live owner & usage metrics
 * @access  Superadmin only
 */
export const getAllRestaurants = async (req, res, next) => {
  try {
    const search = String(req.query?.search || '').trim().toLowerCase()
    const statusFilter = String(req.query?.status || 'all').trim().toLowerCase()

    const restaurants = await Restaurant.find().sort({ createdAt: -1 }).lean()
    const restaurantIds = restaurants.map((r) => r._id)

    const [owners, orderStats, revenueStats, tableStats, menuStats, staffStats] =
      await Promise.all([
        User.find({ restaurantId: { $in: restaurantIds }, role: 'owner' })
          .select('name email phone isActive lastLoginAt restaurantId')
          .lean(),
        Order.aggregate([
          { $match: { restaurantId: { $in: restaurantIds }, status: { $ne: 'cancelled' } } },
          {
            $group: {
              _id: '$restaurantId',
              ordersCount: { $sum: 1 },
              lastOrderAt: { $max: '$createdAt' },
            },
          },
        ]),
        TableSession.aggregate([
          { $match: { restaurantId: { $in: restaurantIds }, paymentStatus: 'paid' } },
          {
            $group: {
              _id: '$restaurantId',
              revenue: { $sum: '$total' },
              paidBillsCount: { $sum: 1 },
            },
          },
        ]),
        Table.aggregate([
          { $match: { restaurantId: { $in: restaurantIds } } },
          { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
        ]),
        MenuItem.aggregate([
          { $match: { restaurantId: { $in: restaurantIds } } },
          { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
        ]),
        User.aggregate([
          { $match: { restaurantId: { $in: restaurantIds }, role: { $ne: 'superadmin' } } },
          { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
        ]),
      ])

    const ownerMap = Object.fromEntries(
      owners.map((o) => [
        o.restaurantId.toString(),
        {
          id: o._id,
          name: o.name,
          email: o.email,
          phone: o.phone || '',
          isActive: o.isActive !== false,
          lastLoginAt: o.lastLoginAt || null,
        },
      ])
    )
    const orderMap = Object.fromEntries(orderStats.map((s) => [s._id.toString(), s]))
    const revMap = Object.fromEntries(revenueStats.map((s) => [s._id.toString(), s]))
    const tableMap = Object.fromEntries(tableStats.map((s) => [s._id.toString(), s.count]))
    const menuMap = Object.fromEntries(menuStats.map((s) => [s._id.toString(), s.count]))
    const staffMap = Object.fromEntries(staffStats.map((s) => [s._id.toString(), s.count]))

    const nowMs = Date.now()
    const sevenDaysMs = 7 * DAY_MS

    let data = restaurants.map((r) => {
      const key = r._id.toString()
      const effectiveStatus = computeEffectivePlanStatus(r)
      const endMs = r.plan?.pilotEndsAt ? new Date(r.plan.pilotEndsAt).getTime() : null
      const daysLeft = endMs !== null ? Math.ceil((endMs - nowMs) / DAY_MS) : null

      return {
        id: r._id,
        name: r.name,
        slug: r.slug,
        city: r.city || '',
        address: r.address || '',
        phone: r.phone || '',
        email: r.email || '',
        whatsappNumber: r.whatsappNumber || '',
        isActive: r.isActive,
        plan: r.plan,
        effectiveStatus,
        daysLeft,
        isExpiringSoon:
          r.isActive &&
          effectiveStatus === 'pilot' &&
          endMs !== null &&
          endMs >= nowMs &&
          endMs - nowMs <= sevenDaysMs,
        settings: {
          taxPercent: r.settings?.taxPercent ?? 0,
          serviceChargePercent: r.settings?.serviceChargePercent ?? 0,
          currency: r.settings?.currency || 'INR',
          brandColor: r.settings?.brandColor || '#f97316',
        },
        owner: ownerMap[key] || null,
        stats: {
          ordersCount: orderMap[key]?.ordersCount || 0,
          lastOrderAt: orderMap[key]?.lastOrderAt || null,
          revenue: Number((revMap[key]?.revenue || 0).toFixed(2)),
          paidBillsCount: revMap[key]?.paidBillsCount || 0,
          tablesCount: tableMap[key] || 0,
          menuItemsCount: menuMap[key] || 0,
          staffCount: staffMap[key] || 0,
        },
        createdAt: r.createdAt,
      }
    })

    if (search) {
      data = data.filter((r) => {
        return (
          r.name.toLowerCase().includes(search) ||
          r.slug.toLowerCase().includes(search) ||
          r.city.toLowerCase().includes(search) ||
          r.phone.toLowerCase().includes(search) ||
          (r.owner?.name || '').toLowerCase().includes(search) ||
          (r.owner?.email || '').toLowerCase().includes(search)
        )
      })
    }

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'expiring') {
        data = data.filter((r) => r.isExpiringSoon)
      } else {
        data = data.filter((r) => r.effectiveStatus === statusFilter)
      }
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/superadmin/restaurants/:id/details
 * @desc    Full dynamic details for one restaurant (staff, recent orders & bills)
 * @access  Superadmin only
 */
export const getRestaurantDetails = async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID' })
    }

    const restaurant = await Restaurant.findById(id).lean()
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    const [staff, recentOrders, recentPayments, tablesCount, categoriesCount, menuItemsCount, customersCount] =
      await Promise.all([
        User.find({ restaurantId: restaurant._id })
          .select('name email phone role isActive lastLoginAt createdAt')
          .sort({ role: 1, createdAt: 1 })
          .lean(),
        Order.find({ restaurantId: restaurant._id })
          .select('orderNumber tableNumber status items createdAt')
          .sort({ createdAt: -1 })
          .limit(8)
          .lean(),
        TableSession.find({ restaurantId: restaurant._id, paymentStatus: 'paid' })
          .select('tableNumber customerName paymentMethod total paidAt')
          .sort({ paidAt: -1 })
          .limit(8)
          .lean(),
        Table.countDocuments({ restaurantId: restaurant._id }),
        Category.countDocuments({ restaurantId: restaurant._id }),
        MenuItem.countDocuments({ restaurantId: restaurant._id }),
        Customer.countDocuments({ restaurantId: restaurant._id }),
      ])

    return res.status(200).json({
      success: true,
      details: {
        restaurant: {
          id: restaurant._id,
          name: restaurant.name,
          slug: restaurant.slug,
          phone: restaurant.phone || '',
          email: restaurant.email || '',
          whatsappNumber: restaurant.whatsappNumber || '',
          city: restaurant.city || '',
          address: restaurant.address || '',
          isActive: restaurant.isActive,
          plan: restaurant.plan,
          effectiveStatus: computeEffectivePlanStatus(restaurant),
          createdAt: restaurant.createdAt,
        },
        counts: {
          tablesCount,
          categoriesCount,
          menuItemsCount,
          customersCount,
          staffCount: staff.length,
        },
        staff: staff.map((u) => ({
          id: u._id,
          name: u.name,
          email: u.email,
          phone: u.phone || '',
          role: u.role,
          isActive: u.isActive !== false,
          lastLoginAt: u.lastLoginAt || null,
          createdAt: u.createdAt,
        })),
        recentOrders: recentOrders.map((o) => ({
          id: o._id,
          orderNumber: o.orderNumber,
          tableNumber: o.tableNumber,
          status: o.status,
          itemsCount: (o.items || []).reduce((s, it) => s + (it.quantity || 1), 0),
          createdAt: o.createdAt,
        })),
        recentPayments: recentPayments.map((p) => ({
          id: p._id,
          tableNumber: p.tableNumber,
          customerName: p.customerName || 'Walk-in',
          paymentMethod: p.paymentMethod || 'cash',
          total: Number((p.total || 0).toFixed(2)),
          paidAt: p.paidAt,
        })),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/superadmin/restaurants/:id
 * @desc    Update restaurant: active/suspend, plan status, extend pilot, info
 * @access  Superadmin only
 */
export const updateRestaurant = async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID' })
    }

    const {
      isActive,
      planStatus,
      extendPilotDays,
      pilotEndsAt,
      name,
      phone,
      email,
      whatsappNumber,
      city,
      address,
    } = req.body

    const restaurant = await Restaurant.findById(id)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    if (typeof isActive === 'boolean') restaurant.isActive = isActive
    if (planStatus && ['pilot', 'active', 'expired'].includes(planStatus)) {
      restaurant.plan.status = planStatus
    }

    if (extendPilotDays && Number(extendPilotDays) > 0) {
      const currentEnd = new Date(restaurant.plan?.pilotEndsAt || Date.now())
      const baseDate = currentEnd.getTime() > Date.now() ? currentEnd : new Date()
      restaurant.plan.pilotEndsAt = new Date(
        baseDate.getTime() + Number(extendPilotDays) * DAY_MS
      )
      restaurant.plan.status = 'pilot'
    } else if (pilotEndsAt) {
      const parsed = new Date(pilotEndsAt)
      if (!Number.isNaN(parsed.getTime())) {
        restaurant.plan.pilotEndsAt = parsed
      }
    }

    if (name !== undefined && String(name).trim()) restaurant.name = String(name).trim()
    if (phone !== undefined) restaurant.phone = String(phone).trim()
    if (email !== undefined) restaurant.email = String(email).trim().toLowerCase()
    if (whatsappNumber !== undefined) {
      restaurant.whatsappNumber = String(whatsappNumber).replace(/\D/g, '').slice(0, 15)
    }
    if (city !== undefined) restaurant.city = String(city).trim()
    if (address !== undefined) restaurant.address = String(address).trim()

    await restaurant.save()

    return res.status(200).json({
      success: true,
      message: 'Restaurant updated successfully',
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        slug: restaurant.slug,
        phone: restaurant.phone,
        email: restaurant.email,
        whatsappNumber: restaurant.whatsappNumber,
        city: restaurant.city,
        address: restaurant.address,
        isActive: restaurant.isActive,
        plan: restaurant.plan,
        effectiveStatus: computeEffectivePlanStatus(restaurant),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   POST /api/superadmin/restaurants/:id/reset-owner-password
 * @desc    Reset owner password for a restaurant and invalidate active tokens
 * @access  Superadmin only
 */
export const resetOwnerPassword = async (req, res, next) => {
  try {
    const { id } = req.params
    const { newPassword } = req.body || {}
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID' })
    }

    const owner = await User.findOne({ restaurantId: id, role: 'owner' })
    if (!owner) {
      return res.status(404).json({ success: false, message: 'Owner account not found' })
    }

    const plainPassword =
      newPassword && String(newPassword).length >= 8
        ? String(newPassword)
        : generateTempPassword()

    owner.passwordHash = await User.hashPassword(plainPassword)
    owner.passwordChangedAt = new Date()
    await owner.save()

    return res.status(200).json({
      success: true,
      message: `Password reset for ${owner.email}`,
      ownerEmail: owner.email,
      temporaryPassword: plainPassword,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/superadmin/restaurants/:id
 * @desc    Permanently delete a restaurant and its tenant records (requires confirmSlug)
 * @access  Superadmin only
 */
export const deleteRestaurant = async (req, res, next) => {
  try {
    const { id } = req.params
    const confirmSlug = String(req.body?.confirmSlug || req.query?.confirmSlug || '').trim()

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID' })
    }

    const restaurant = await Restaurant.findById(id)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    if (confirmSlug !== restaurant.slug) {
      return res.status(400).json({
        success: false,
        message: `Please type '${restaurant.slug}' to confirm permanent deletion`,
      })
    }

    const rid = restaurant._id
    await Promise.all([
      User.deleteMany({ restaurantId: rid }),
      Table.deleteMany({ restaurantId: rid }),
      Category.deleteMany({ restaurantId: rid }),
      MenuItem.deleteMany({ restaurantId: rid }),
      Order.deleteMany({ restaurantId: rid }),
      TableSession.deleteMany({ restaurantId: rid }),
      Customer.deleteMany({ restaurantId: rid }),
      ServiceRequest.deleteMany({ restaurantId: rid }),
      Restaurant.deleteOne({ _id: rid }),
    ])

    return res.status(200).json({
      success: true,
      message: `Restaurant '${restaurant.name}' and all associated records deleted`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/superadmin/leads
 * @desc    List all pilot/demo leads submitted from the landing page
 * @access  Superadmin only
 */
export const getAllLeads = async (req, res, next) => {
  try {
    const statusFilter = String(req.query?.status || 'all').trim().toLowerCase()
    const query =
      statusFilter && statusFilter !== 'all' ? { status: statusFilter } : {}
    const leads = await Lead.find(query).sort({ createdAt: -1 }).lean()

    return res.status(200).json({
      success: true,
      count: leads.length,
      data: leads.map((l) => ({
        id: l._id,
        name: l.name,
        restaurantName: l.restaurantName,
        phone: l.phone,
        email: l.email || '',
        city: l.city || '',
        source: l.source || 'landing',
        status: l.status || 'new',
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
      })),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/superadmin/leads/:id
 * @desc    Update pilot lead status
 * @access  Superadmin only
 */
export const updateLeadStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status } = req.body || {}
    const allowed = ['new', 'contacted', 'demo_done', 'pilot', 'closed']

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID' })
    }
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${allowed.join(', ')}`,
      })
    }

    const lead = await Lead.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean()
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' })
    }

    return res.status(200).json({
      success: true,
      message: 'Lead status updated',
      lead: { id: lead._id, status: lead.status },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/superadmin/leads/:id
 * @desc    Delete a pilot lead
 * @access  Superadmin only
 */
export const deleteLead = async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID' })
    }

    const deleted = await Lead.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Lead not found' })
    }

    return res.status(200).json({ success: true, message: 'Lead deleted' })
  } catch (error) {
    next(error)
  }
}
