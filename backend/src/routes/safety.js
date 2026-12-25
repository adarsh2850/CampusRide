const express = require('express');
const Booking = require('../models/Booking');
const Ride = require('../models/Ride');
const SosAlert = require('../models/SosAlert');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { sosSchema } = require('../validators/schemas');
const { sendMail } = require('../utils/mailer');
const { emitToAdmins } = require('../sockets');

const router = express.Router();

router.post('/sos', ...protect, validate(sosSchema), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking || booking.status !== 'in_progress') {
      return res.status(409).json({ message: 'SOS is available during an active ride' });
    }
    const ride = await Ride.findById(booking.rideId);
    const isParty =
      String(booking.commuterId) === String(req.user._id) || String(ride.riderId) === String(req.user._id);
    if (!isParty) return res.status(403).json({ message: 'Not allowed' });

    const alert = await SosAlert.create({
      userId: req.user._id,
      bookingId: booking._id,
      rideId: ride._id,
      location: { type: 'Point', coordinates: [req.body.lng, req.body.lat] },
      note: req.body.note || '',
    });

    const contact = req.user.emergencyContact || {};
    if (contact.email) {
      await sendMail({
        to: contact.email,
        subject: 'CampusRide SOS alert',
        text: `${req.user.name} triggered SOS at ${req.body.lat}, ${req.body.lng}. Phone: ${contact.phone || 'n/a'}.`,
      });
    }
    emitToAdmins('safety:sos', {
      alertId: alert._id,
      userId: req.user._id,
      lat: req.body.lat,
      lng: req.body.lng,
      emergencyContact: contact,
    });
    res.status(201).json({ alertId: alert._id, emergencyContact: contact });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
