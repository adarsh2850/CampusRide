const express = require('express');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { protect, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { verifyRiderSchema } = require('../validators/schemas');
const { publicUser } = require('./presenters');

const router = express.Router();

router.get('/riders/pending', ...protect, requireRole('admin'), async (req, res, next) => {
  try {
    const riders = await User.find({ 'vehicle.verificationStatus': 'pending' }).select(
      '-passwordHash -emailOtpHash'
    );
    res.json({ riders: riders.map(publicUser) });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/pending-settlement', ...protect, requireRole('admin'), async (req, res, next) => {
  try {
    const bookings = await Booking.find({ status: 'completed', paymentStatus: 'pending' })
      .populate('commuterId', 'name email')
      .populate({ path: 'rideId', populate: { path: 'riderId', select: 'name email' } })
      .sort({ createdAt: -1 });
    res.json({
      bookings: bookings.map((booking) => ({
        id: booking._id,
        rideId: booking.rideId?._id,
        commuter: booking.commuterId,
        rider: booking.rideId?.riderId,
        createdAt: booking.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/riders/:id/verification',
  ...protect,
  requireRole('admin'),
  validate(verifyRiderSchema),
  async (req, res, next) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user || user.role !== 'rider') return res.status(404).json({ message: 'Rider not found' });
      user.vehicle.verificationStatus = req.body.verificationStatus;
      await user.save();
      res.json({ user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
