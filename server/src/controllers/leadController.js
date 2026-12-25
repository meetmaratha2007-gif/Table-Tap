import { Lead } from '../models/Lead.js'
import { validateLeadInput } from '../utils/validator.js'

export const createLead = async (req, res, next) => {
  try {
    const { name, restaurantName, phone, email, city, source } = req.body

    // Validate input
    const { isValid, errors, sanitized } = validateLeadInput({
      name,
      restaurantName,
      phone,
      email,
      city,
    })

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      })
    }

    // Duplicate check: if same phone or email already submitted an active request
    const dupQuery = [{ phone: sanitized.phone }]
    if (sanitized.email) {
      dupQuery.push({ email: sanitized.email })
    }
    const existing = await Lead.findOne({
      $or: dupQuery,
      status: { $in: ['new', 'contacted', 'demo_done', 'pilot'] },
    }).lean()

    if (existing) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_REQUEST',
        message:
          'Your request is already under review. We have received your details and will contact you shortly!',
      })
    }

    // Save lead to MongoDB
    const lead = await Lead.create({
      name: sanitized.name,
      restaurantName: sanitized.restaurantName,
      phone: sanitized.phone,
      email: sanitized.email || '',
      city: sanitized.city,
      source: source || 'landing',
      status: 'new',
    })

    return res.status(201).json({
      success: true,
      message: 'Demo request received successfully',
      data: {
        id: lead._id,
        name: lead.name,
        restaurantName: lead.restaurantName,
        email: lead.email,
        createdAt: lead.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

// Superadmin only: List all leads
export const getLeads = async (req, res, next) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 })
    res.status(200).json({
      success: true,
      count: leads.length,
      data: leads,
    })
  } catch (error) {
    next(error)
  }
}

// Superadmin only: Update lead status
export const updateLeadStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const ALLOWED_STATUSES = ['new', 'contacted', 'demo_done', 'pilot', 'closed']
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`,
      })
    }

    const lead = await Lead.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    )

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Lead status updated successfully',
      data: lead,
    })
  } catch (error) {
    next(error)
  }
}
