// same radius as geolib (backend ODX + eQSL email distance) so numbers match
const EARTH_RADIUS_KM = 6378.137;

const toRad = (d) => (d * Math.PI) / 180;
const toDeg = (r) => (r * 180) / Math.PI;

function getCoords(q) {
  if (!q) return null;
  const { fromStationLat, fromStationLon, toStationLat, toStationLon } = q;
  const vals = [fromStationLat, fromStationLon, toStationLat, toStationLon];
  if (!vals.every((v) => typeof v === "number" && Number.isFinite(v))) {
    return null;
  }
  return vals;
}

/** Great-circle distance in km (1 decimal) between the QSO stations, or null. */
export function qsoDistanceKm(q) {
  const c = getCoords(q);
  if (!c) return null;
  const [lat1, lon1, lat2, lon2] = c;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const d = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  return Math.round(d * 10) / 10;
}

/** Initial bearing in degrees (0-359) from the "from" to the "to" station, or null. */
export function qsoBearingDeg(q) {
  const c = getCoords(q);
  if (!c) return null;
  const [lat1, lon1, lat2, lon2] = c;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360) % 360;
}
