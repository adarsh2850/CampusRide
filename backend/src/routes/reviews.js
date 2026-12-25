const express = require('express');
const Booking = require('../models/Booking');
const Ride = require('../models/Ride');
const Review = require('../models/Review');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { reviewSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/', ...protect, validate(reviewSchema), async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.body.rideId);
    if (!ride || ride.status !== 'completed') {
      return res.status(409).json({ message: 'Reviews open after the ride is completed' });
    }
    const booking = await Booking.findOne({ rideId: ride._id, status: 'completed' });
    if (!booking) return res.status(404).json({ message: 'Completed booking not found' });

    const riderId = String(ride.riderId);
    const commuterId = String(booking.commuterId);
    const viewer = String(req.user._id);
    if (viewer !== riderId && viewer !== commuterId) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const revieweeId = viewer === riderId ? commuterId : riderId;

    const review = await Review.create({
      rideId: ride._id,
      reviewerId: req.user._id,
      revieweeId,
      rating: req.body.rating,
      tags: req.body.tags,
      comment: req.body.comment || '',
    });

    const stats = await Review.aggregate([
      { $match: { revieweeId: review.revieweeId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await User.updateOne(
      { _id: review.revieweeId },
      { ratingAvg: Math.round(stats[0].avg * 10) / 10, ratingCount: stats[0].count }
    );
    res.status(201).json({ reviewId: review._id });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already reviewed this ride' });
    next(err);
  }
});

module.exports = router;
