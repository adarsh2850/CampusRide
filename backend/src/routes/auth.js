const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { registerSchema, verifySchema, loginSchema } = require('../validators/schemas');
const { generateNumericOtp, hashOtp, safeEqual } = require('../utils/otp');
const { publicUser } = require('./presenters');

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true });

function setTokenCookie(res, userId, tokenVersion = 0) {
  const token = jwt.sign({ sub: userId, ver: tokenVersion }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      phone,
      role,
    });
    res.status(201).json({ message: 'Account created' });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-email', authLimiter, validate(verifySchema), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if (!user || !user.emailOtpHash || user.emailOtpExpires < new Date()) {
      return res.status(400).json({ message: 'Code is invalid or expired' });
    }
    if (!safeEqual(hashOtp(req.body.otp), user.emailOtpHash)) {
      return res.status(400).json({ message: 'Code is invalid or expired' });
    }
    user.isEmailVerified = true;
    user.emailOtpHash = undefined;
    user.emailOtpExpires = undefined;
    await user.save();
    res.json({ message: 'Email verified' });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.isSuspended) return res.status(403).json({ message: 'Account suspended' });
    setTokenCookie(res, user._id.toString(), Number(user.tokenVersion || 0));
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', ...protect, async (req, res, next) => {
  try {
    req.user.tokenVersion = Number(req.user.tokenVersion || 0) + 1;
    await req.user.save();
    res.clearCookie('token');
    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', ...protect, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
