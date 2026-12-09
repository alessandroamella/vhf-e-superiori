const A = "A".charCodeAt(0);

/**
 * Convert lat/lon to a Maidenhead locator.
 * @param {number} lat
 * @param {number} lon
 * @param {number} precision 2 (field), 4 (square) or 6 (subsquare)
 */
export function latLonToLocator(lat, lon, precision = 6) {
  const clampedLat = Math.min(Math.max(lat, -90), 90 - 1e-9);
  const clampedLon = Math.min(Math.max(lon, -180), 180 - 1e-9);
  const lo = clampedLon + 180;
  const la = clampedLat + 90;

  let out =
    String.fromCharCode(A + Math.floor(lo / 20)) +
    String.fromCharCode(A + Math.floor(la / 10));
  if (precision < 4) return out;

  const loRem = lo % 20;
  const laRem = la % 10;
  out += String(Math.floor(loRem / 2)) + String(Math.floor(laRem / 1));
  if (precision < 6) return out;

  const loSub = loRem % 2;
  const laSub = laRem % 1;
  out +=
    String.fromCharCode(A + Math.min(23, Math.floor(loSub / (5 / 60)))) +
    String.fromCharCode(A + Math.min(23, Math.floor(laSub / (2.5 / 60))));
  return out;
}

/** Parse the first 4 characters of a locator into its SW corner (lat, lon). */
export function squareToSouthWest(square) {
  const s = String(square || "").toUpperCase();
  if (!/^[A-R]{2}\d{2}/.test(s)) return null;
  return {
    lon: (s.charCodeAt(0) - A) * 20 - 180 + Number(s[2]) * 2,
    lat: (s.charCodeAt(1) - A) * 10 - 90 + Number(s[3]),
  };
}
