const express = require('express');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { protect, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { bookingSchema, respondSchema, startSchema, settlementSchema } = require('../validators/schemas');
const { generateNumericOtp, safeEqual } = require('../utils/otp');
const { publicBooking } = require('./presenters');
const { emitToUser } = require('../sockets');

const router = express.Router();

router.get('/mine', ...protect, async (req, res, next) => {
  try {
    const asRider = await Ride.find({ riderId: req.user._id }).select('_id');
    const bookings = await Booking.find({
      $or: [{ commuterId: req.user._id }, { rideId: { $in: asRider.map((r) => r._id) } }],
    }).sort({ createdAt: -1 });
    res.json({ bookings: bookings.map((b) => publicBooking(b, req.user._id)) });
  } catch (err) {
    next(err);
  }
});

router.post('/', ...protect, validate(bookingSchema), async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.body.rideId).populate('riderId');
    if (!ride || ride.status !== 'scheduled' || ride.seatsAvailable < 1) {
      return res.status(404).json({ message: 'Ride is not open' });
    }
    if (String(ride.riderId._id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot book your own ride' });
    }
    if (ride.preferences.womenOnly && req.user.gender !== 'female') {
      return res.status(403).json({ message: 'This ride is women-only' });
    }
    if (ride.preferences.sameDept) {
      if (!req.user.department || req.user.department !== ride.riderId.department) {
        return res.status(403).json({ message: "This ride is limited to the rider's department" });
      }
    }
    const duplicate = await Booking.findOne({
      rideId: ride._id,
      commuterId: req.user._id,
      status: { $in: ['pending', 'accepted', 'in_progress'] },
    });
    if (duplicate) return res.status(409).json({ message: 'You already have a request on this ride' });

    const booking = await Booking.create({
      rideId: ride._id,
      commuterId: req.user._id,
      pickupPoint: { type: 'Point', coordinates: [req.body.pickup.lng, req.body.pickup.lat] },
      pickupLabel: req.body.pickupLabel || '',
    });
    emitToUser(ride.riderId._id, 'booking:requested', { bookingId: booking._id, rideId: ride._id });
    res.status(201).json({ booking: publicBooking(booking, req.user._id) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/respond', ...protect, validate(respondSchema), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const ride = await Ride.findById(booking.rideId);
    if (!ride || String(ride.riderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the rider can respond' });
    }
    if (booking.status !== 'pending') {
      return res.status(409).json({ message: 'Booking is no longer pending' });
    }
    if (req.body.action === 'reject') {
      booking.status = 'rejected';
      await booking.save();
      emitToUser(booking.commuterId, 'booking:rejected', { bookingId: booking._id });
      return res.json({ booking: publicBooking(booking, req.user._id) });
    }

    const updated = await Ride.findOneAndUpdate(
      { _id: ride._id, status: 'scheduled', seatsAvailable: { $gte: 1 } },
      { $inc: { seatsAvailable: -1 } },
      { new: true }
    );
    if (!updated) return res.status(409).json({ message: 'Seat is no longer available' });

    try {
      booking.status = 'accepted';
      booking.startOtp = generateNumericOtp(4);
      await booking.save();
    } catch (err) {
      await Ride.updateOne({ _id: ride._id }, { $inc: { seatsAvailable: 1 } });
      throw err;
    }
    emitToUser(booking.commuterId, 'booking:accepted', { bookingId: booking._id });
    res.json({ booking: publicBooking(booking, req.user._id) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/start', ...protect, validate(startSchema), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking || booking.status !== 'accepted' || !booking.startOtp) {
      return res.status(409).json({ message: 'Ride cannot be started' });
    }
    const ride = await Ride.findById(booking.rideId);
    if (!ride || String(ride.riderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the rider can start the ride' });
    }
    if (!safeEqual(req.body.otp, booking.startOtp)) {
      return res.status(400).json({ message: 'Incorrect start code' });
    }
    booking.status = 'in_progress';
    ride.status = 'active';
    await booking.save();
    await ride.save();
    emitToUser(booking.commuterId, 'ride:started', { bookingId: booking._id, rideId: ride._id });
    res.json({ booking: publicBooking(booking, req.user._id) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/complete', ...protect, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking || booking.status !== 'in_progress') {
      return res.status(409).json({ message: 'Ride is not in progress' });
    }
    const ride = await Ride.findById(booking.rideId);
    if (!ride || String(ride.riderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the rider can complete the ride' });
    }
    booking.status = 'completed';
    ride.status = 'completed';
    ride.liveLocation = undefined;
    ride.liveLocationAt = undefined;
    await booking.save();
    await ride.save();
    res.json({ booking: publicBooking(booking, req.user._id) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/pay', ...protect, requireRole('admin'), validate(settlementSchema), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking || booking.status !== 'completed') {
      return res.status(409).json({ message: 'Payment can be marked after the ride is completed' });
    }
    if (booking.paymentStatus === 'settled') {
      return res.status(409).json({ message: 'Payment already settled' });
    }
    booking.paymentStatus = 'settled';
    booking.settlementReference = req.body.settlementReference;
    booking.settlementEvidenceUrl = req.body.settlementEvidenceUrl || '';
    booking.settledAt = new Date();
    booking.settledBy = req.user._id;
    await booking.save();
    res.json({ booking: publicBooking(booking, req.user._id) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
