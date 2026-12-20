import mongoose from 'mongoose'

const extraItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Extra name is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Extra price is required'],
      min: [0, 'Price cannot be negative'],
    },
  },
  { _id: false }
)

const sizeOptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Size name is required'],
      trim: true,
      maxlength: 40,
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Size extra price cannot be negative'],
    },
  },
  { _id: false }
)

const dealOptionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Deal title is required'],
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Deal price cannot be negative'],
    },
    pairedItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      default: null,
    },
    pairedItemName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    pairedItemImage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
  },
  { _id: false }
)

const menuItemSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant ID is required'],
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [120, 'Item name cannot exceed 120 characters'],
    },
    nameHi: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Hindi item name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      url: { type: String, default: null },
      thumbUrl: { type: String, default: null },
    },
    isAvailable: {
      type: Boolean,
      default: true, // Live availability toggle
      index: true,
    },
    hasSpiceLevel: {
      type: Boolean,
      default: false,
    },
    spiceLevels: {
      type: [String],
      default: ['mild', 'medium', 'spicy'],
    },
    sizes: {
      type: [sizeOptionSchema],
      default: [],
    },
    allergens: {
      type: [String],
      default: [],
    },
    allowAllergyNote: {
      type: Boolean,
      default: false,
    },
    extras: {
      type: [extraItemSchema],
      default: [],
    },
    deals: {
      type: [dealOptionSchema],
      default: [],
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
)

menuItemSchema.index({ restaurantId: 1, categoryId: 1, isAvailable: 1 })
menuItemSchema.index({ restaurantId: 1, sortOrder: 1 })

export const MenuItem = mongoose.model('MenuItem', menuItemSchema)
