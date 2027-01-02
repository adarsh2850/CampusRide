const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { requireRole, verifySessionToken } = require('../src/middleware/auth');
const {
  registerSchema,
  settlementSchema,
} = require('../src/validators/schemas');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'security-regression-test-secret';

test('registration accepts commuter/rider roles and rejects admin role', () => {
  const base = {
    name: 'Security Test',
    email: 'security@example.com',
    password: 'TestPass123!',
    phone: '9876543210',
  };
  assert.equal(registerSchema.validate({ ...base, role: 'commuter' }).error, undefined);
  assert.equal(registerSchema.validate({ ...base, role: 'rider' }).error, undefined);
  assert.ok(registerSchema.validate({ ...base, role: 'admin' }).error);
});

test('registration rejects invalid Indian mobile numbers', () => {
  const base = {
    name: 'Security Test',
    email: 'security@example.com',
    password: 'TestPass123!',
    role: 'commuter',
  };
  assert.ok(registerSchema.validate({ ...base, phone: '1234567890' }).error);
  assert.ok(registerSchema.validate({ ...base, phone: '98765' }).error);
});

test('settlement confirmation requires a reference and valid evidence URL', () => {
  assert.equal(
    settlementSchema.validate({
      settlementReference: 'UPI-123456',
      settlementEvidenceUrl: 'https://example.com/evidence',
    }).error,
    undefined
  );
  assert.ok(settlementSchema.validate({}).error);
  assert.ok(
    settlementSchema.validate({
      settlementReference: 'UPI-123456',
      settlementEvidenceUrl: 'not-a-url',
    }).error
  );
});

test('requireRole allows admin and rejects commuter', () => {
  const adminMiddleware = requireRole('admin');
  let nextCalled = false;
  adminMiddleware(
    { user: { role: 'admin' } },
    { status: () => ({ json: () => {} }) },
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, true);

  let statusCode = 0;
  adminMiddleware(
    { user: { role: 'commuter' } },
    {
      status: (code) => {
        statusCode = code;
        return { json: () => {} };
      },
    },
    () => {}
  );
  assert.equal(statusCode, 403);
});

test('session token version is signed and verified', () => {
  const token = jwt.sign(
    { sub: '507f1f77bcf86cd799439011', ver: 3 },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  const payload = verifySessionToken(token);
  assert.equal(payload.sub, '507f1f77bcf86cd799439011');
  assert.equal(payload.ver, 3);
  assert.equal(Number(payload.ver) !== 4, true);
});
