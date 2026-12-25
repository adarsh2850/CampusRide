const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    origin: { type: pointSchema, required: true },
    destination: { type: pointSchema, required: true },
    originLabel: { type: String, required: true },
    destinationLabel: { type: String, required: true },
    routePolyline: { type: String, default: '' },
    departureTime: { type: Date, required: true },
    scheduleType: { type: String, enum: ['one_time', 'recurring'], default: 'one_time' },
    weekdays: [{ type: Number, min: 0, max: 6 }],
    seatsTotal: { type: Number, default: 1, min: 1, max: 1 },
    seatsAvailable: { type: Number, default: 1, min: 0, max: 1 },
    distanceKm: { type: Number, required: true },
    fareShare: { type: Number, required: true },
    preferences: {
      womenOnly: { type: Boolean, default: false },
      sameDept: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    liveLocation: {
      type: pointSchema,
      required: false,
    },
    liveLocationAt: { type: Date },
  },
  { timestamps: true }
);

rideSchema.index({ origin: '2dsphere' });

module.exports = mongoose.model('Ride', rideSchema);
