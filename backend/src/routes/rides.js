const express = require('express');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { protect, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { rideSchema } = require('../validators/schemas');
const { haversineKm, fareShareForKm } = require('../utils/fare');
const { publicRide } = require('./presenters');

const router = express.Router();

function toPoint(lng, lat) {
  return { type: 'Point', coordinates: [lng, lat] };
}

function dayWindow(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const offsetMin = Number(process.env.TZ_OFFSET_MINUTES || 330);
  const start = new Date(Date.UTC(y, m - 1, d) - offsetMin * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end, weekday };
}

router.post('/', ...protect, requireRole('rider'), validate(rideSchema), async (req, res, next) => {
  try {
    if (req.user.vehicle.verificationStatus !== 'verified') {
      return res.status(403).json({ message: 'Vehicle must be verified before posting' });
    }
    if (req.body.scheduleType === 'recurring' && req.body.weekdays.length === 0) {
      return res.status(400).json({ message: 'Recurring rides need at least one weekday' });
    }
    const km = haversineKm(
      req.body.origin.lng,
      req.body.origin.lat,
      req.body.destination.lng,
      req.body.destination.lat
    );
    const ride = await Ride.create({
      riderId: req.user._id,
      origin: toPoint(req.body.origin.lng, req.body.origin.lat),
      destination: toPoint(req.body.destination.lng, req.body.destination.lat),
      originLabel: req.body.originLabel,
      destinationLabel: req.body.destinationLabel,
      routePolyline: req.body.routePolyline || '',
      departureTime: req.body.departureTime,
      scheduleType: req.body.scheduleType,
      weekdays: req.body.weekdays,
      fareShare: fareShareForKm(km),
      distanceKm: Math.round(km * 10) / 10,
      preferences: req.body.preferences,
    });
    res.status(201).json({ ride: publicRide(ride) });
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.min(1000, Math.max(500, Number(req.query.radius) || 1000));
    if (!req.query.date || Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'lat, lng, and date (YYYY-MM-DD) are required' });
    }
    const { start, end, weekday } = dayWindow(req.query.date);
    const filter = {
      status: 'scheduled',
      seatsAvailable: { $gt: 0 },
      origin: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius,
        },
      },
      $or: [
        { scheduleType: 'one_time', departureTime: { $gte: start, $lt: end } },
        { scheduleType: 'recurring', weekdays: weekday },
      ],
    };
    if (req.query.destination) filter.destinationLabel = req.query.destination;
    const rides = await Ride.find(filter).populate('riderId', 'name ratingAvg department vehicle.helmetAvailable');
    res.json({ rides: rides.map(publicRide) });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', ...protect, requireRole('rider'), async (req, res, next) => {
  try {
    const rides = await Ride.find({ riderId: req.user._id }).sort({ departureTime: 1 });
    res.json({ rides: rides.map(publicRide) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', ...protect, requireRole('rider'), validate(rideSchema), async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride || String(ride.riderId) !== String(req.user._id)) {
      return res.status(404).json({ message: 'Ride not found' });
    }
    const taken = await Booking.exists({
      rideId: ride._id,
      status: { $in: ['accepted', 'in_progress', 'completed'] },
    });
    if (taken || ride.status !== 'scheduled') {
      return res.status(409).json({ message: 'Only an unbooked scheduled ride can be edited' });
    }
    const km = haversineKm(
      req.body.origin.lng,
      req.body.origin.lat,
      req.body.destination.lng,
      req.body.destination.lat
    );
    Object.assign(ride, {
      origin: toPoint(req.body.origin.lng, req.body.origin.lat),
      destination: toPoint(req.body.destination.lng, req.body.destination.lat),
      originLabel: req.body.originLabel,
      destinationLabel: req.body.destinationLabel,
      routePolyline: req.body.routePolyline || '',
      departureTime: req.body.departureTime,
      scheduleType: req.body.scheduleType,
      weekdays: req.body.weekdays,
      fareShare: fareShareForKm(km),
      distanceKm: Math.round(km * 10) / 10,
      preferences: req.body.preferences,
    });
    await ride.save();
    res.json({ ride: publicRide(ride) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', ...protect, requireRole('rider'), async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride || String(ride.riderId) !== String(req.user._id)) {
      return res.status(404).json({ message: 'Ride not found' });
    }
    const taken = await Booking.exists({
      rideId: ride._id,
      status: { $in: ['accepted', 'in_progress'] },
    });
    if (taken) return res.status(409).json({ message: 'Cancel the active booking first' });
    ride.status = 'cancelled';
    await ride.save();
    await Booking.updateMany({ rideId: ride._id, status: 'pending' }, { status: 'cancelled' });
    res.json({ ride: publicRide(ride) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
