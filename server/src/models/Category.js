import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [100, 'Category name cannot exceed 100 characters'],
    },
    nameHi: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Hindi category name cannot exceed 100 characters'],
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
)

categorySchema.index({ restaurantId: 1, sortOrder: 1 })

export const Category = mongoose.model('Category', categorySchema)
