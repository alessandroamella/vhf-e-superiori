/* global db, print, printjson */
// biome-ignore-all lint/correctness/noUndeclaredVariables: mongosh globals
// READ-ONLY audit of QSOs possibly damaged by the old ADIF import bugs:
//  1. fromStationLat/Lon truncated to integers by parseInt
//  2. `locator` set to the CONTACTED station's gridsquare instead of the sender's
// Usage: mongosh "<MONGO_URI>" --quiet scripts/audit-adif-qsos.mongosh.js
// Nothing is modified.

const truncated = db.qsos
  .find(
    {
      fromStationLat: { $type: "number" },
      $expr: {
        $and: [
          { $eq: ["$fromStationLat", { $trunc: "$fromStationLat" }] },
          { $eq: ["$fromStationLon", { $trunc: "$fromStationLon" }] },
        ],
      },
    },
    {
      callsign: 1,
      event: 1,
      fromStation: 1,
      fromStationLat: 1,
      fromStationLon: 1,
      locator: 1,
      qsoDate: 1,
      source: 1,
    },
  )
  .toArray();
print(
  `QSOs with integer fromStationLat/Lon (likely truncated): ${truncated.length}`,
);
for (const q of truncated.slice(0, 50)) printjson(q);

// Locator vs fromStation coords: a 4-char locator square spans 2° lon x 1° lat.
// If the stored locator's square doesn't contain fromStationLat/Lon, it was
// probably the contacted station's gridsquare.
function sq(lat, lon) {
  const L = "ABCDEFGHIJKLMNOPQR";
  const x = lon + 180,
    y = lat + 90;
  return (
    L[Math.floor(x / 20)] +
    L[Math.floor(y / 10)] +
    Math.floor((x % 20) / 2) +
    Math.floor(y % 10)
  );
}
let mismatched = 0;
db.qsos
  .find(
    {
      locator: { $type: "string" },
      fromStationLat: { $type: "number" },
      fromStationLon: { $type: "number" },
    },
    {
      callsign: 1,
      event: 1,
      locator: 1,
      fromStationLat: 1,
      fromStationLon: 1,
      toStationLat: 1,
      toStationLon: 1,
    },
  )
  .forEach((q) => {
    if (q.locator.length < 4) return;
    if (
      q.locator.slice(0, 4).toUpperCase() !==
      sq(q.fromStationLat, q.fromStationLon)
    ) {
      mismatched++;
      if (mismatched <= 50) printjson(q);
    }
  });
print(
  `QSOs whose locator square doesn't contain the sender's coords: ${mismatched}`,
);
