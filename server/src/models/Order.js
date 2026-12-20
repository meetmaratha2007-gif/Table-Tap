import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: [true, 'Menu item ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Item name snapshot is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Item price snapshot is required'],
      min: 0,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: 1,
      default: 1,
    },
    spiceLevel: {
      type: String,
      trim: true,
      default: '',
    },
    selectedSize: {
      name: { type: String, trim: true, default: '' },
      price: { type: Number, default: 0, min: 0 },
    },
    extras: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        _id: false,
      },
    ],
    selectedDeals: [
      {
        title: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        _id: false,
      },
    ],
    allergyNote: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant ID is required'],
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TableSession',
      required: [true, 'Session ID is required'],
      index: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: [true, 'Table ID is required'],
      index: true,
    },
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      trim: true,
    },
    orderNumber: {
      type: Number,
      required: [true, 'Order number is required'],
    },
    items: {
      type: [orderItemSchema],
      required: [true, 'Order must contain at least one item'],
      validate: [val => val.length > 0, 'Order must have at least one item'],
    },
    idempotencyKey: {
      type: String,
      required: [true, 'Idempotency key is required'],
      trim: true,
      index: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Order note cannot exceed 300 characters'],
    },
    status: {
      type: String,
      enum: ['placed', 'with_staff', 'ready', 'served', 'cancelled'],
      default: 'placed',
      index: true,
    },
    cancelReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Cancel reason cannot exceed 200 characters'],
    },
    isReorder: {
      type: Boolean,
      default: false,
    },
    autoClosed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
)

orderSchema.index({ restaurantId: 1, idempotencyKey: 1 }, { unique: true })
orderSchema.index({ restaurantId: 1, status: 1, createdAt: -1 })
orderSchema.index({ restaurantId: 1, orderNumber: 1 })
orderSchema.index({ restaurantId: 1, sessionId: 1 })

export const Order = mongoose.model('Order', orderSchema)
