export type BandClass = "HF" | "VHF" | "UHF" | "SHF";

/** Coarse ITU band class of a frequency in MHz (30 / 300 / 3000 MHz boundaries). */
export function bandFromFrequency(mhz: number): BandClass {
  if (mhz < 30) return "HF";
  if (mhz < 300) return "VHF";
  if (mhz < 3000) return "UHF";
  return "SHF";
}

// IARU Region 1 amateur allocations (MHz), widened a bit so national
// variants still match. Matched by range, not by exact frequency.
const IARU_BANDS: { from: number; to: number; label: string }[] = [
  { from: 1.8, to: 2.0, label: "160m" },
  { from: 3.5, to: 4.0, label: "80m" },
  { from: 5.3, to: 5.45, label: "60m" },
  { from: 7.0, to: 7.3, label: "40m" },
  { from: 10.1, to: 10.15, label: "30m" },
  { from: 14.0, to: 14.35, label: "20m" },
  { from: 18.068, to: 18.168, label: "17m" },
  { from: 21.0, to: 21.45, label: "15m" },
  { from: 24.89, to: 24.99, label: "12m" },
  { from: 28.0, to: 29.7, label: "10m" },
  { from: 50, to: 54, label: "6m" },
  { from: 69.9, to: 70.5, label: "4m" },
  { from: 144, to: 148, label: "2m" },
  { from: 220, to: 225, label: "1.25m" },
  { from: 420, to: 450, label: "70cm" },
  { from: 902, to: 928, label: "33cm" },
  { from: 1240, to: 1300, label: "23cm" },
  { from: 2300, to: 2450, label: "13cm" },
  { from: 3300, to: 3500, label: "9cm" },
  { from: 5650, to: 5850, label: "6cm" },
  { from: 10000, to: 10500, label: "3cm" },
  { from: 24000, to: 24250, label: "1.2cm" },
  { from: 47000, to: 47200, label: "6mm" },
];

const formatMhz = (mhz: number) =>
  `${Number.isInteger(mhz) ? mhz : Number(mhz.toFixed(3))} MHz`;

/** IARU band name for a frequency (e.g. 144 → "2m"), or "<x> MHz" if outside any band. */
export function bandLabel(mhz: number): string {
  const band = IARU_BANDS.find((b) => mhz >= b.from && mhz <= b.to);
  return band ? band.label : formatMhz(mhz);
}

/** Event band: derived from the frequency when there is one, else the legacy free-text value. */
export function resolveEventBand(
  band?: string,
  frequencyMhz?: number,
): string | undefined {
  return frequencyMhz ? bandFromFrequency(frequencyMhz) : band;
}
