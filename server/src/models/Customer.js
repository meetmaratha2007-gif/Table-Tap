import mongoose from 'mongoose'

const AVATAR_COLORS = [
  '#ea580c',
  '#0284c7',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#e11d48',
  '#0d9488',
  '#4f46e5',
]

export const pickAvatarColor = (seed = '') => {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

export const parseBirthdayInput = (raw = '') => {
  const clean = String(raw || '').trim()
  if (!clean) return null
  // Supports YYYY-MM-DD or MM-DD
  const fullMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean)
  const shortMatch = /^(\d{2})-(\d{2})$/.exec(clean)
  const month = fullMatch ? parseInt(fullMatch[2], 10) : shortMatch ? parseInt(shortMatch[1], 10) : 0
  const day = fullMatch ? parseInt(fullMatch[3], 10) : shortMatch ? parseInt(shortMatch[2], 10) : 0
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return {
    birthDate: clean.slice(0, 10),
    birthMonth: month,
    birthDay: day,
  }
}

const customerSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: 'Guest',
      maxlength: 60,
    },
    avatarColor: {
      type: String,
      default: '#ea580c',
    },
    visitCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    totalOrders: {
      type: Number,
      default: 1,
      min: 0,
    },
    totalSpentPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    firstVisitAt: {
      type: Date,
      default: Date.now,
    },
    lastVisitAt: {
      type: Date,
      default: Date.now,
    },
    lastTableNumber: {
      type: String,
      default: '',
    },
    lastSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TableSession',
      default: null,
    },
    birthDate: {
      type: String,
      trim: true,
      default: '',
      maxlength: 16,
    },
    birthMonth: {
      type: Number,
      min: 1,
      max: 12,
      default: null,
    },
    birthDay: {
      type: Number,
      min: 1,
      max: 31,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

customerSchema.index({ restaurantId: 1, phone: 1 }, { unique: true })
customerSchema.index({ restaurantId: 1, visitCount: -1, lastVisitAt: -1 })
customerSchema.index({ restaurantId: 1, lastVisitAt: 1 })

export const Customer = mongoose.model('Customer', customerSchema)
