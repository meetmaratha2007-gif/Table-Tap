import mongoose from 'mongoose'

const tableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant ID is required'],
      index: true,
    },
    number: {
      type: String,
      required: [true, 'Table number is required'],
      trim: true,
    },
    label: {
      type: String,
      trim: true,
      default: '',
    },
    section: {
      type: String,
      trim: true,
      default: 'hall', // e.g. "hall", "outdoor", "reception area"
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    qrToken: {
      type: String,
      required: [true, 'QR token is required'],
      select: false, // Never return in queries by default
    },
    qrTokenRotatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Compound unique index: table number must be unique per restaurant
tableSchema.index({ restaurantId: 1, number: 1 }, { unique: true })

export const Table = mongoose.model('Table', tableSchema)
