import mongoose from 'mongoose'

const billItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      default: null,
    },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    note: { type: String, default: '', trim: true, maxlength: 200 },
  },
  { _id: false }
)

const billSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    billNumber: {
      type: String,
      required: true,
      trim: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TableSession',
      default: null,
      index: true,
    },
    tableNumber: {
      type: String,
      default: 'Walk-in',
      trim: true,
    },
    customerName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    customerPhone: {
      type: String,
      default: '',
      trim: true,
      maxlength: 20,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    items: {
      type: [billItemSchema],
      default: [],
    },
    subtotal: { type: Number, required: true, default: 0, min: 0 },
    taxPercent: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    serviceChargePercent: { type: Number, default: 0, min: 0 },
    serviceCharge: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    tipAmount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid'],
      default: 'unpaid',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['', 'cash', 'upi', 'card', 'bank_transfer'],
      default: '',
    },
    source: {
      type: String,
      enum: ['manual', 'table_qr'],
      default: 'manual',
    },
    paidAt: { type: Date, default: null },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    paidByName: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdByName: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
)

billSchema.index({ restaurantId: 1, createdAt: -1 })

export const Bill = mongoose.model('Bill', billSchema)
