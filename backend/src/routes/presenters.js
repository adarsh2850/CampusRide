function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    phone: user.phone,
    department: user.department,
    year: user.year,
    profilePhoto: user.profilePhoto,
    gender: user.gender,
    vehicle: user.vehicle,
    emergencyContact: user.emergencyContact,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
  };
}

function publicRide(ride) {
  const rider = ride.riderId && ride.riderId.name ? ride.riderId : null;
  return {
    id: ride._id,
    origin: ride.origin,
    destination: ride.destination,
    originLabel: ride.originLabel,
    destinationLabel: ride.destinationLabel,
    departureTime: ride.departureTime,
    scheduleType: ride.scheduleType,
    weekdays: ride.weekdays,
    seatsAvailable: ride.seatsAvailable,
    fareShare: ride.fareShare,
    distanceKm: ride.distanceKm,
    preferences: ride.preferences,
    status: ride.status,
    rider: rider
      ? {
          id: rider._id,
          name: rider.name,
          ratingAvg: rider.ratingAvg,
          department: rider.department,
          helmetAvailable: rider.vehicle?.helmetAvailable || false,
        }
      : { id: ride.riderId },
  };
}

function publicBooking(booking, viewerId) {
  const isCommuter = String(booking.commuterId?._id || booking.commuterId) === String(viewerId);
  return {
    id: booking._id,
    rideId: booking.rideId?._id || booking.rideId,
    commuterId: booking.commuterId?._id || booking.commuterId,
    pickupPoint: booking.pickupPoint,
    pickupLabel: booking.pickupLabel,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    startOtp: isCommuter ? booking.startOtp : undefined,
    createdAt: booking.createdAt,
  };
}

module.exports = { publicUser, publicRide, publicBooking };
