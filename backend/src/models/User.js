const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['commuter', 'rider', 'admin'], default: 'commuter' },
    isEmailVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    phone: { type: String, default: '' },
    department: { type: String, default: '' },
    year: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    gender: { type: String, enum: ['female', 'male', 'other', 'unspecified'], default: 'unspecified' },
    vehicle: {
      model: { type: String, default: '' },
      plateNumber: { type: String, default: '' },
      licenseNumber: { type: String, default: '' },
      licenseImageUrl: { type: String, default: '' },
      rcImageUrl: { type: String, default: '' },
      helmetAvailable: { type: Boolean, default: false },
      verificationStatus: {
        type: String,
        enum: ['none', 'pending', 'verified', 'rejected'],
        default: 'none',
      },
    },
    emergencyContact: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    emailOtpHash: { type: String },
    emailOtpExpires: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
