import mongoose from 'mongoose'

const serviceRequestSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    tableNumber: {
      type: String,
      required: true,
      trim: true,
    },
    tableLabel: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: ['waiter_call', 'bill_request'],
      required: true,
      index: true,
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tipAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      trim: true,
      default: '',
    },
    splitWays: {
      type: Number,
      default: 1,
      min: 1,
    },
    payerName: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'done'],
      default: 'pending',
      index: true,
    },
    attendedAt: {
      type: Date,
      default: null,
    },
    attendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    attendedByName: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

serviceRequestSchema.index({ restaurantId: 1, status: 1, createdAt: -1 })

export const ServiceRequest = mongoose.model('ServiceRequest', serviceRequestSchema)
