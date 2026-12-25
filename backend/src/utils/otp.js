const crypto = require('crypto');

function generateNumericOtp(length) {
  const max = 10 ** length;
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, '0');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function isCollegeEmail(email) {
  const domain = email.split('@')[1] || '';
  const allowed = (process.env.COLLEGE_EMAIL_DOMAINS || 'ac.in,edu')
    .split(',')
    .map((d) => d.trim().replace(/^\./, ''))
    .filter(Boolean);
  return allowed.some((d) => domain === d || domain.endsWith(`.${d}`));
}

module.exports = { generateNumericOtp, hashOtp, safeEqual, isCollegeEmail };
