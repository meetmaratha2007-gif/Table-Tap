import mongoose from 'mongoose'
import { ServiceRequest } from '../models/ServiceRequest.js'
import { getIO } from '../config/socket.js'

/**
 * @route   GET /api/service-requests
 * @desc    List pending and recently attended service bell & bill requests for restaurant staff
 * @access  Private (Owner, Manager, Reception, Staff)
 */
export const getServiceRequests = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId
    const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000)

    const requests = await ServiceRequest.find({
      restaurantId,
      $or: [
        { status: 'pending' },
        { status: 'done', attendedAt: { $gte: fourHoursAgo } },
      ],
    })
      .sort({ status: 1, createdAt: -1 })
      .limit(50)
      .lean()

    return res.status(200).json({
      success: true,
      requests: requests.map((r) => ({
        id: r._id.toString(),
        tableNumber: r.tableNumber,
        tableLabel: r.tableLabel || `Table ${r.tableNumber}`,
        type: r.type,
        message: r.message || '',
        amount: r.amount || 0,
        tipAmount: r.tipAmount || 0,
        paymentMethod: r.paymentMethod || '',
        splitWays: r.splitWays || 1,
        payerName: r.payerName || '',
        status: r.status,
        attendedAt: r.attendedAt,
        attendedByName: r.attendedByName || '',
        createdAt: r.createdAt,
      })),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/service-requests/:id/done
 * @desc    Mark a service bell or bill payment request as attended / done
 * @access  Private (Owner, Manager, Reception, Staff)
 */
export const markServiceRequestDone = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid service request ID' })
    }

    const updated = await ServiceRequest.findOneAndUpdate(
      {
        _id: id,
        restaurantId,
      },
      {
        $set: {
          status: 'done',
          attendedAt: new Date(),
          attendedBy: req.user._id,
          attendedByName: req.user.name || '',
        },
      },
      { new: true }
    )

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Service request not found' })
    }

    const io = getIO()
    if (io) {
      io.to(`restaurant:${restaurantId.toString()}`).emit('service_request:updated', {
        requestId: updated._id.toString(),
        status: updated.status,
        tableNumber: updated.tableNumber,
        type: updated.type,
      })
    }

    return res.status(200).json({
      success: true,
      request: {
        id: updated._id.toString(),
        tableNumber: updated.tableNumber,
        tableLabel: updated.tableLabel,
        type: updated.type,
        status: updated.status,
        attendedAt: updated.attendedAt,
      },
    })
  } catch (error) {
    next(error)
  }
}
