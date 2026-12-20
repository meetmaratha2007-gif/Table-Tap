import mongoose from 'mongoose'

const counterSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
)

// Unique counter per sequence name per restaurant
counterSchema.index({ restaurantId: 1, name: 1 }, { unique: true })

export const Counter = mongoose.model('Counter', counterSchema)

/**
 * Atomically increment and return the next sequential number
 * @param {mongoose.Types.ObjectId|string} restaurantId
 * @param {string} name - e.g. 'orderNumber'
 * @returns {Promise<number>}
 */
export const getNextSequence = async (restaurantId, name = 'orderNumber') => {
  const counter = await Counter.findOneAndUpdate(
    { restaurantId, name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  return counter.seq
}
