const jwt = require('jsonwebtoken');
const User = require('../models/User');

function verifySessionToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    const payload = verifySessionToken(token);
    req.userId = payload.sub;
    req.sessionVersion = Number(payload.ver || 0);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid session' });
  }
}

async function loadUser(req, res, next) {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.isSuspended) {
      return res.status(401).json({ message: 'Account unavailable' });
    }
    if (Number(user.tokenVersion || 0) !== req.sessionVersion) {
      return res.status(401).json({ message: 'Session expired' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    next();
  };
}

const protect = [requireAuth, loadUser];

module.exports = { protect, requireRole, verifySessionToken };
