import mongoose from 'mongoose'

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: [120, 'Restaurant name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be URL-safe (lowercase letters, numbers, hyphens)'],
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    plan: {
      status: {
        type: String,
        enum: ['pilot', 'active', 'expired'],
        default: 'pilot',
      },
      pilotEndsAt: {
        type: Date,
        default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days pilot
      },
    },
    settings: {
      currency: {
        type: String,
        default: 'INR',
        trim: true,
      },
      taxPercent: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      serviceChargePercent: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      wifiName: {
        type: String,
        default: '',
        trim: true,
        maxlength: 60,
      },
      wifiPassword: {
        type: String,
        default: '',
        trim: true,
        maxlength: 60,
      },
      googleReviewUrl: {
        type: String,
        default: '',
        trim: true,
        maxlength: 300,
      },
      upiId: {
        type: String,
        default: '',
        trim: true,
        maxlength: 100,
      },
      bankDetails: {
        type: String,
        default: '',
        trim: true,
        maxlength: 300,
      },
      brandColor: {
        type: String,
        default: '#f97316',
        trim: true,
        maxlength: 16,
      },
      themeMode: {
        type: String,
        enum: ['light', 'dark'],
        default: 'light',
      },
      banners: {
        type: [String],
        default: [],
      },
      coupons: [
        {
          code: { type: String, required: true, trim: true, uppercase: true, maxlength: 24 },
          type: { type: String, enum: ['percent', 'flat'], default: 'percent' },
          value: { type: Number, required: true, min: 1 },
          minOrder: { type: Number, default: 0, min: 0 },
          isActive: { type: Boolean, default: true },
          _id: false,
        },
      ],
      paymentModes: {
        upi: { type: Boolean, default: true },
        card: { type: Boolean, default: true },
        cash: { type: Boolean, default: true },
        bankTransfer: { type: Boolean, default: true },
      },
      googleSheetsId: {
        type: String,
        default: '1BYTgY2gaCS69w_NJvQgUV2MwepA2lE8xLubx0w8m5zA',
        trim: true,
        maxlength: 120,
      },
      googleSheetsWebhookUrl: {
        type: String,
        default: '',
        trim: true,
        maxlength: 400,
      },
      googleSheetsAutoSync: {
        type: Boolean,
        default: true,
      },
      googleSheetsLastSyncedAt: {
        type: Date,
        default: null,
      },
      offerWhatsappTemplate: {
        type: String,
        default:
          'Hi {name}! Special offer from {cafe}: Use coupon *{coupon}* for *{discount}* on your next visit. See you soon!',
        trim: true,
        maxlength: 500,
      },
      offerCouponCode: {
        type: String,
        default: 'WELCOME20',
        trim: true,
        uppercase: true,
        maxlength: 24,
      },
      birthdayWishTemplate: {
        type: String,
        default:
          'Happy Birthday {name}! Wishing you a wonderful year ahead from {cafe}. Celebrate with us & enjoy *{discount}* off using coupon *{coupon}*!',
        trim: true,
        maxlength: 500,
      },
      birthdayCouponCode: {
        type: String,
        default: 'BDAY25',
        trim: true,
        uppercase: true,
        maxlength: 24,
      },
      geofenceEnabled: {
        type: Boolean,
        default: false,
      },
      latitude: {
        type: Number,
        default: null,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        default: null,
        min: -180,
        max: 180,
      },
      allowedRadiusMeters: {
        type: Number,
        default: 150,
        min: 30,
        max: 1000,
      },
    },
  },
  {
    timestamps: true,
  }
)

export const Restaurant = mongoose.model('Restaurant', restaurantSchema)
