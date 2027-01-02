const { Server } = require('socket.io');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { verifySessionToken } = require('../middleware/auth');

let io;

function userFromCookie(header) {
  const raw = (header || '')
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith('token='));
  if (!raw) return null;
  const token = decodeURIComponent(raw.slice('token='.length));
  try {
    const payload = verifySessionToken(token);
    return { sub: payload.sub, ver: Number(payload.ver || 0) };
  } catch {
    return null;
  }

}

async function socketUser(socket) {
  const user = await User.findById(socket.userId).select('role isSuspended tokenVersion');
  if (!user || user.isSuspended || Number(user.tokenVersion || 0) !== socket.userVersion) {
    return null;
  }
  return user;
}

function initSockets(server, clientOrigin) {
  io = new Server(server, { cors: { origin: clientOrigin, credentials: true } });

  io.use(async (socket, next) => {
    try {
      const session = userFromCookie(socket.handshake.headers.cookie);
      if (!session) return next(new Error('unauthorized'));
      const user = await User.findById(session.sub).select('role isSuspended tokenVersion');
      if (!user || user.isSuspended || Number(user.tokenVersion || 0) !== session.ver) {
        return next(new Error('unauthorized'));
      }
      socket.userId = session.sub;
      socket.userVersion = session.ver;
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('ride:join', async (rideId, ack) => {
      if (!(await socketUser(socket))) return ack?.({ ok: false });
      const ride = await Ride.findById(rideId);
      if (!ride) return ack?.({ ok: false });
      const booking = await Booking.findOne({
        rideId,
        status: { $in: ['accepted', 'in_progress', 'completed'] },
      });
      const allowed =
        String(ride.riderId) === socket.userId || (booking && String(booking.commuterId) === socket.userId);
      if (!allowed) return ack?.({ ok: false });
      socket.join(`ride:${rideId}`);
      ack?.({ ok: true });
    });

    socket.on('location:update', async ({ rideId, lat, lng }) => {
      if (!(await socketUser(socket))) return;
      const ride = await Ride.findById(rideId);
      if (!ride || String(ride.riderId) !== socket.userId || ride.status !== 'active') return;
      ride.liveLocation = { type: 'Point', coordinates: [lng, lat] };
      ride.liveLocationAt = new Date();
      await ride.save();
      socket.to(`ride:${rideId}`).emit('location:rider', { rideId, lat, lng, at: ride.liveLocationAt });
    });

    socket.on('chat:send', async ({ rideId, text }) => {
      if (!(await socketUser(socket))) return;
      const message = String(text || '').trim().slice(0, 500);
      if (!message || !socket.rooms.has(`ride:${rideId}`)) return;
      io.to(`ride:${rideId}`).emit('chat:message', {
        rideId,
        from: socket.userId,
        text: message,
        at: new Date().toISOString(),
      });
    });

    socket.on('admin:join', async () => {
      const user = await socketUser(socket);
      if (user?.role === 'admin') socket.join('admins');
    });
  });
}

function emitToUser(userId, event, payload) {
  io?.to(`user:${userId}`).emit(event, payload);
}

function emitToAdmins(event, payload) {
  io?.to('admins').emit(event, payload);
}

module.exports = { initSockets, emitToUser, emitToAdmins };
