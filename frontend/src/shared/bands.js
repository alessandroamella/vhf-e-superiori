// Mirror of backend/src/utils/bands.ts (keep in sync)

/** Coarse band class from a frequency in MHz (30 / 300 / 3000 MHz). */
export function bandFromFrequency(mhz) {
  if (mhz < 30) return "HF";
  if (mhz < 300) return "VHF";
  if (mhz < 3000) return "UHF";
  return "SHF";
}

const IARU_BANDS = [
  [1.8, 2.0, "160m"],
  [3.5, 4.0, "80m"],
  [5.3, 5.45, "60m"],
  [7.0, 7.3, "40m"],
  [10.1, 10.15, "30m"],
  [14.0, 14.35, "20m"],
  [18.068, 18.168, "17m"],
  [21.0, 21.45, "15m"],
  [24.89, 24.99, "12m"],
  [28.0, 29.7, "10m"],
  [50, 54, "6m"],
  [69.9, 70.5, "4m"],
  [144, 148, "2m"],
  [220, 225, "1.25m"],
  [420, 450, "70cm"],
  [902, 928, "33cm"],
  [1240, 1300, "23cm"],
  [2300, 2450, "13cm"],
  [3300, 3500, "9cm"],
  [5650, 5850, "6cm"],
  [10000, 10500, "3cm"],
  [24000, 24250, "1.2cm"],
  [47000, 47200, "6mm"],
];

export const formatMhz = (mhz) =>
  `${Number.isInteger(mhz) ? mhz : Number(mhz.toFixed(3))} MHz`;

/** IARU band name (144 → "2m"), or "<x> MHz" outside known bands. */
export function bandLabel(mhz) {
  const b = IARU_BANDS.find(([from, to]) => mhz >= from && mhz <= to);
  return b ? b[2] : formatMhz(mhz);
}

/** "2m · 144 MHz" */
export function frequencyLabel(mhz) {
  const label = bandLabel(mhz);
  const f = formatMhz(mhz);
  return label === f ? f : `${label} · ${f}`;
}

export const QUICK_FREQUENCIES = [50, 144, 432, 1296];
