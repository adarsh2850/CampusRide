function haversineKm(lng1, lat1, lng2, lat2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function fareShareForKm(distanceKm) {
  const perKm = Number(process.env.FARE_PER_KM || 8);
  const min = Number(process.env.FARE_MIN || 15);
  const max = Number(process.env.FARE_MAX || 40);
  const raw = Math.round(distanceKm * perKm);
  return Math.min(max, Math.max(min, raw));
}

module.exports = { haversineKm, fareShareForKm };
