import crypto from 'crypto'
import { Restaurant } from '../models/Restaurant.js'
import { User } from '../models/User.js'

/**
 * Generate a clean URL-friendly slug
 */
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/**
 * @route   POST /api/superadmin/restaurants
 * @desc    Create a new restaurant with 30-day pilot + its owner user in one step
 * @access  Superadmin only
 */
export const createRestaurantWithOwner = async (req, res, next) => {
  try {
    const {
      name,
      slug: customSlug,
      phone,
      city,
      address,
      logoUrl,
      settings,
      ownerName,
      ownerEmail,
      ownerPhone,
      ownerPassword,
    } = req.body

    // 1. Validate restaurant & owner fields
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Restaurant name is required' })
    }
    if (!ownerName || !ownerName.trim()) {
      return res.status(400).json({ success: false, message: 'Owner name is required' })
    }
    if (!ownerEmail || !ownerEmail.trim()) {
      return res.status(400).json({ success: false, message: 'Owner email is required' })
    }

    // 2. Prepare slug
    let slug = (customSlug || generateSlug(name)).toLowerCase().trim()
    if (!slug) {
      slug = `restaurant-${Date.now().toString(36)}`
    }

    const existingSlug = await Restaurant.findOne({ slug })
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`
    }

    // 3. Check if owner email is already taken
    const normalizedOwnerEmail = ownerEmail.toLowerCase().trim()
    const existingUser = await User.findOne({ email: normalizedOwnerEmail })
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: `A user with email '${normalizedOwnerEmail}' already exists`,
      })
    }

    // 4. Create Restaurant with 30-day pilot
    const pilotEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    const restaurant = await Restaurant.create({
      name: name.trim(),
      slug,
      phone: phone || '',
      city: city || '',
      address: address || '',
      logoUrl: logoUrl || '',
      isActive: true,
      plan: {
        status: 'pilot',
        pilotEndsAt,
      },
      settings: settings || { currency: 'INR', taxPercent: 0, serviceChargePercent: 0 },
    })

    // 5. Generate temporary password if not provided
    const plainPassword = ownerPassword && ownerPassword.length >= 8
      ? ownerPassword
      : crypto.randomBytes(6).toString('base64url').slice(0, 10) + 'A1!'

    const passwordHash = await User.hashPassword(plainPassword)

    // 6. Create Owner user linked to the new restaurant
    const owner = await User.create({
      restaurantId: restaurant._id,
      name: ownerName.trim(),
      email: normalizedOwnerEmail,
      phone: ownerPhone || phone || '',
      passwordHash,
      role: 'owner',
      isActive: true,
    })

    return res.status(201).json({
      success: true,
      message: 'Restaurant and owner created successfully',
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        slug: restaurant.slug,
        phone: restaurant.phone,
        city: restaurant.city,
        plan: restaurant.plan,
        isActive: restaurant.isActive,
        createdAt: restaurant.createdAt,
      },
      owner: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        role: owner.role,
      },
      // Returned ONCE in response for owner onboarding
      temporaryPassword: plainPassword,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/superadmin/restaurants
 * @desc    List all restaurants with their owner details
 * @access  Superadmin only
 */
export const getAllRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find().sort({ createdAt: -1 })

    // Fetch owners for each restaurant
    const restaurantIds = restaurants.map(r => r._id)
    const owners = await User.find({
      restaurantId: { $in: restaurantIds },
      role: 'owner',
    }).select('name email phone restaurantId')

    const ownerMap = {}
    owners.forEach(o => {
      ownerMap[o.restaurantId.toString()] = {
        id: o._id,
        name: o.name,
        email: o.email,
        phone: o.phone,
      }
    })

    const data = restaurants.map(r => ({
      id: r._id,
      name: r.name,
      slug: r.slug,
      city: r.city,
      phone: r.phone,
      isActive: r.isActive,
      plan: r.plan,
      settings: r.settings,
      owner: ownerMap[r._id.toString()] || null,
      createdAt: r.createdAt,
    }))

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
 * @route   PATCH /api/superadmin/restaurants/:id
 * @desc    Update restaurant: activate/deactivate, extend pilot, or change plan status
 * @access  Superadmin only
 */
export const updateRestaurant = async (req, res, next) => {
  try {
    const { id } = req.params
    const { isActive, planStatus, extendPilotDays, pilotEndsAt, name, phone, city } = req.body

    const restaurant = await Restaurant.findById(id)
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' })
    }

    if (typeof isActive === 'boolean') {
      restaurant.isActive = isActive
    }

    if (planStatus && ['pilot', 'active', 'expired'].includes(planStatus)) {
      restaurant.plan.status = planStatus
    }

    if (extendPilotDays && Number(extendPilotDays) > 0) {
      const currentEnd = new Date(restaurant.plan.pilotEndsAt || Date.now())
      const baseDate = currentEnd > new Date() ? currentEnd : new Date()
      restaurant.plan.pilotEndsAt = new Date(baseDate.getTime() + Number(extendPilotDays) * 24 * 60 * 60 * 1000)
      restaurant.plan.status = 'pilot'
    } else if (pilotEndsAt) {
      restaurant.plan.pilotEndsAt = new Date(pilotEndsAt)
    }

    if (name) restaurant.name = name.trim()
    if (phone) restaurant.phone = phone.trim()
    if (city) restaurant.city = city.trim()

    await restaurant.save()

    return res.status(200).json({
      success: true,
      message: 'Restaurant updated successfully',
      restaurant,
    })
  } catch (error) {
    next(error)
  }
}
