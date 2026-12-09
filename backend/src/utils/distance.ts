import { getDistance, getGreatCircleBearing } from "geolib";

type Coords = {
  fromStationLat?: number | null;
  fromStationLon?: number | null;
  toStationLat?: number | null;
  toStationLon?: number | null;
};

const hasCoords = (q: Coords) =>
  [q.fromStationLat, q.fromStationLon, q.toStationLat, q.toStationLon].every(
    (v) => typeof v === "number" && Number.isFinite(v),
  );

/** Great-circle distance between sender and contacted station, in km (1 decimal) */
export function qsoDistanceKm(q: Coords): number | null {
  if (!hasCoords(q)) return null;
  const m = getDistance(
    { latitude: q.fromStationLat!, longitude: q.fromStationLon! },
    { latitude: q.toStationLat!, longitude: q.toStationLon! },
  );
  return Math.round(m / 100) / 10;
}

/** Initial bearing from sender to contacted station, in degrees (0-359) */
export function qsoBearingDeg(q: Coords): number | null {
  if (!hasCoords(q)) return null;
  return Math.round(
    getGreatCircleBearing(
      { latitude: q.fromStationLat!, longitude: q.fromStationLon! },
      { latitude: q.toStationLat!, longitude: q.toStationLon! },
    ),
  );
}

export type OdxEntry = {
  qsoId: string;
  fromCallsign: string;
  toCallsign: string;
  distanceKm: number;
  band?: string;
  qsoDate?: Date;
};

type OdxQso = Coords & {
  _id: unknown;
  callsign: string;
  band?: string;
  qsoDate?: Date;
  fromStationCallsignOverride?: string;
  fromStation?: unknown;
};

/** Longest QSOs (ODX), at most one entry per sender/contacted pair */
export function topOdx(qsos: OdxQso[], limit = 10): OdxEntry[] {
  const best = new Map<string, OdxEntry>();
  for (const q of qsos) {
    const distanceKm = qsoDistanceKm(q);
    if (!distanceKm) continue;
    const fs = q.fromStation as { callsign?: string } | undefined;
    const fromCallsign =
      q.fromStationCallsignOverride ||
      (fs && typeof fs === "object" ? fs.callsign : undefined) ||
      "?";
    const key = `${fromCallsign}|${q.callsign}`;
    const prev = best.get(key);
    if (!prev || prev.distanceKm < distanceKm) {
      best.set(key, {
        qsoId: String(q._id),
        fromCallsign,
        toCallsign: q.callsign,
        distanceKm,
        band: q.band,
        qsoDate: q.qsoDate,
      });
    }
  }
  return [...best.values()]
    .sort((a, b) => b.distanceKm - a.distanceKm)
    .slice(0, limit);
}
