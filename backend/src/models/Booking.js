const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    commuterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    pickupPoint: { type: pointSchema, required: true },
    pickupLabel: { type: String, default: '' },
    startOtp: { type: String },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: { type: String, enum: ['pending', 'settled'], default: 'pending' },
    settlementReference: { type: String, default: '' },
    settlementEvidenceUrl: { type: String, default: '' },
    settledAt: { type: Date },
    settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

bookingSchema.index({ rideId: 1, commuterId: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
