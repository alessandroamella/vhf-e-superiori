/* global db, print */
// biome-ignore-all lint/correctness/noUndeclaredVariables: mongosh globals
// READ-ONLY: for each event without `frequencyMhz`, suggest one from its QSOs
// (most common QSO `frequency`, else most common QSO `band`).
// Usage: mongosh "<MONGO_URI>" --quiet scripts/suggest-event-frequencies.mongosh.js
// Nothing is modified: set the frequency from the admin events page.

// QSO band text → typical frequency (MHz)
const BAND_TO_MHZ = {
  "6M": 50,
  "4M": 70,
  "2M": 144,
  "1.25M": 222,
  "70CM": 432,
  "33CM": 902,
  "23CM": 1296,
  "13CM": 2320,
  "9CM": 3400,
  "6CM": 5760,
  "3CM": 10368,
};

const pct = (n, tot) => `${Math.round((n / tot) * 100)}%`;

const events = db.events
  .find(
    { $or: [{ frequencyMhz: { $exists: false } }, { frequencyMhz: null }] },
    { name: 1, date: 1, band: 1 },
  )
  .sort({ date: 1 })
  .toArray();

print(`${events.length} events without frequencyMhz\n`);

for (const ev of events) {
  const date = ev.date ? ev.date.toISOString().slice(0, 10) : "????-??-??";
  const head = `${date}  ${ev._id}  "${ev.name}" (band: ${ev.band})`;
  const total = db.qsos.countDocuments({ event: ev._id });
  if (!total) {
    print(`${head}\n    no QSOs: nothing to suggest\n`);
    continue;
  }

  const freqs = db.qsos
    .aggregate([
      { $match: { event: ev._id, frequency: { $type: "number", $gt: 0 } } },
      { $group: { _id: { $round: ["$frequency", 0] }, n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ])
    .toArray();
  const bands = db.qsos
    .aggregate([
      { $match: { event: ev._id } },
      { $group: { _id: { $toUpper: "$band" }, n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ])
    .toArray();

  let suggestion = null;
  let why = "";
  if (freqs.length) {
    suggestion = freqs[0]._id;
    why = `${pct(freqs[0].n, total)} of QSOs have frequency ~${freqs[0]._id} MHz`;
  } else if (bands.length && BAND_TO_MHZ[bands[0]._id]) {
    suggestion = BAND_TO_MHZ[bands[0]._id];
    why = `${pct(bands[0].n, total)} of QSOs are ${bands[0]._id}`;
  }

  const bandSummary = bands.map((b) => `${b._id}=${b.n}`).join(", ");
  print(head);
  print(
    suggestion
      ? `    suggest ${suggestion} MHz: ${why}`
      : "    no suggestion (unknown band text)",
  );
  print(`    ${total} QSOs, bands: ${bandSummary}\n`);
}
