import mongoose from 'mongoose'

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    restaurantName: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: [120, 'Restaurant name cannot exceed 120 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[6-9][0-9]{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: [160, 'Email cannot exceed 160 characters'],
    },
    city: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    source: {
      type: String,
      default: 'landing',
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['new', 'contacted', 'demo_done', 'pilot', 'closed'],
        message: '{VALUE} is not a valid lead status',
      },
      default: 'new',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
)

export const Lead = mongoose.model('Lead', leadSchema)
