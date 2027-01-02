const Joi = require('joi');

const point = Joi.object({
  lng: Joi.number().min(-180).max(180).required(),
  lat: Joi.number().min(-90).max(90).required(),
});

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
  phone: Joi.string().trim().pattern(/^(?:\+91[\s-]?)?[6-9]\d{9}$/).required(),
  role: Joi.string().valid('commuter', 'rider').required(),
});

const verifySchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const profileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  phone: Joi.string().trim().max(20).allow(''),
  department: Joi.string().trim().max(80).allow(''),
  year: Joi.string().trim().max(20).allow(''),
  profilePhoto: Joi.string().uri().allow(''),
  gender: Joi.string().valid('female', 'male', 'other', 'unspecified'),
  emergencyContact: Joi.object({
    name: Joi.string().trim().max(80).allow(''),
    phone: Joi.string().trim().max(20).allow(''),
    email: Joi.string().email().allow(''),
  }),
});

const vehicleSchema = Joi.object({
  model: Joi.string().trim().min(1).max(80).required(),
  plateNumber: Joi.string().trim().min(4).max(20).required(),
  licenseNumber: Joi.string().trim().min(4).max(30).required(),
  licenseImageUrl: Joi.string().uri().allow(''),
  rcImageUrl: Joi.string().uri().allow(''),
  helmetAvailable: Joi.boolean().required(),
});

const rideSchema = Joi.object({
  origin: point.required(),
  destination: point.required(),
  originLabel: Joi.string().trim().min(2).max(120).required(),
  destinationLabel: Joi.string().trim().min(2).max(120).required(),
  routePolyline: Joi.string().allow(''),
  departureTime: Joi.date().iso().required(),
  scheduleType: Joi.string().valid('one_time', 'recurring').default('one_time'),
  weekdays: Joi.array().items(Joi.number().integer().min(0).max(6)).default([]),
  preferences: Joi.object({
    womenOnly: Joi.boolean().default(false),
    sameDept: Joi.boolean().default(false),
  }).default(),
});

const bookingSchema = Joi.object({
  rideId: Joi.string().hex().length(24).required(),
  pickup: point.required(),
  pickupLabel: Joi.string().trim().max(120).allow(''),
});

const respondSchema = Joi.object({
  action: Joi.string().valid('accept', 'reject').required(),
});

const startSchema = Joi.object({
  otp: Joi.string().length(4).required(),
});

const sosSchema = Joi.object({
  bookingId: Joi.string().hex().length(24).required(),
  lat: Joi.number().min(-90).max(90).required(),
  lng: Joi.number().min(-180).max(180).required(),
  note: Joi.string().max(300).allow(''),
});

const reviewSchema = Joi.object({
  rideId: Joi.string().hex().length(24).required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  tags: Joi.array().items(Joi.string().trim().max(40)).max(6).default([]),
  comment: Joi.string().max(500).allow(''),
});

const verifyRiderSchema = Joi.object({
  verificationStatus: Joi.string().valid('verified', 'rejected').required(),
});

const settlementSchema = Joi.object({
  settlementReference: Joi.string().trim().min(4).max(120).required(),
  settlementEvidenceUrl: Joi.string().uri().allow('').max(500),
});

module.exports = {
  registerSchema,
  verifySchema,
  loginSchema,
  profileSchema,
  vehicleSchema,
  rideSchema,
  bookingSchema,
  respondSchema,
  startSchema,
  sosSchema,
  reviewSchema,
  verifyRiderSchema,
  settlementSchema,
};
