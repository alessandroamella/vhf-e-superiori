import { getDistance, getGreatCircleBearing } from "geolib";
import { bandFromFrequency, bandLabel } from "./bands";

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

export type OdxBucket = {
  /** representative frequency of the bucket (lowest seen), null = events without a frequency */
  frequencyMhz: number | null;
  /** IARU band name ("2m"), null for the unassigned bucket */
  label: string | null;
  band: string | null;
  qsoCount: number;
  entries: OdxEntry[];
};

/**
 * Yearly ODX split by event frequency. Events in the same IARU band
 * (e.g. 144.0 and 144.3) share a bucket; events without a frequency
 * go into a `frequencyMhz: null` bucket, sorted last.
 */
export function odxByFrequency(
  groups: { frequencyMhz?: number | null; qsos: OdxQso[] }[],
  limit = 10,
): OdxBucket[] {
  const buckets = new Map<
    string,
    { frequencyMhz: number | null; label: string | null; qsos: OdxQso[] }
  >();
  for (const g of groups) {
    const f = g.frequencyMhz && g.frequencyMhz > 0 ? g.frequencyMhz : null;
    const label = f === null ? null : bandLabel(f);
    const key = label ?? "__none__";
    const b = buckets.get(key);
    if (b) {
      b.qsos.push(...g.qsos);
      if (f !== null && (b.frequencyMhz === null || f < b.frequencyMhz))
        b.frequencyMhz = f;
    } else {
      buckets.set(key, { frequencyMhz: f, label, qsos: [...g.qsos] });
    }
  }
  return [...buckets.values()]
    .filter((b) => b.qsos.length > 0)
    .map((b) => ({
      frequencyMhz: b.frequencyMhz,
      label: b.label,
      band: b.frequencyMhz === null ? null : bandFromFrequency(b.frequencyMhz),
      qsoCount: b.qsos.length,
      entries: topOdx(b.qsos, limit),
    }))
    .sort(
      (a, b) =>
        (a.frequencyMhz ?? Number.POSITIVE_INFINITY) -
        (b.frequencyMhz ?? Number.POSITIVE_INFINITY),
    );
}
