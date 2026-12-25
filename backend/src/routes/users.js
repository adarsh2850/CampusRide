const express = require('express');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { profileSchema, vehicleSchema } = require('../validators/schemas');
const { publicUser } = require('./presenters');

const router = express.Router();

router.patch('/me', ...protect, validate(profileSchema), async (req, res, next) => {
  try {
    Object.assign(req.user, req.body);
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (err) {
    next(err);
  }
});

router.put('/me/vehicle', ...protect, validate(vehicleSchema), async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') req.user.role = 'rider';
    req.user.vehicle = { ...req.body, verificationStatus: 'pending' };
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
