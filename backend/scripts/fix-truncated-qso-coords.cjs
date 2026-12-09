#!/usr/bin/env node
// Repairs QSOs damaged by the old ADIF import bugs:
//  1. fromStationLat/Lon truncated to integers (parseInt)
//  2. `locator` set to the CONTACTED station's grid instead of the sender's
//
// Coordinates are recovered, in order of preference, from:
//  a. "sibling": another QSO of the same station in the same event with
//     non-integer coords (exact)
//  b. "geocode": Google geocoding of the stored fromStationCity/Province
//     (approximate, town centre)
// A candidate is accepted only if it falls inside the 1°x1° cell the truncated
// value came from, so a wrong city or sibling can never move a QSO elsewhere.
// The locator is recomputed from the sender coords only when the stored one
// points at the contacted station (bug 2).
//
// Usage (from anywhere):
//   BACKEND_DIR=~/vhf-e-superiori/backend node fix-truncated-qso-coords.cjs          # dry run
//   BACKEND_DIR=~/vhf-e-superiori/backend node fix-truncated-qso-coords.cjs --apply  # write
// Dry run writes the plan to ./qso-coordfix-plan.json. --apply first copies the
// original docs into the `qsos_backup_coordfix_20261209` collection.

const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

const BACKEND_DIR = path.resolve(
  process.env.BACKEND_DIR || path.join(__dirname, ".."),
);
const req = createRequire(path.join(BACKEND_DIR, "package.json"));
const mongoose = req("mongoose");

const APPLY = process.argv.includes("--apply");
const BACKUP = "qsos_backup_coordfix_20261209";

function loadEnv() {
  const env = {};
  const txt = fs.readFileSync(path.join(BACKEND_DIR, ".env"), "utf8");
  for (const line of txt.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const UP = "ABCDEFGHIJKLMNOPQRSTUVWX";
const LO = "abcdefghijklmnopqrstuvwx";
function qth(lat, lon) {
  const EPS = 1e-9;
  const x = lon + 180;
  const y = lat + 90;
  return (
    UP[Math.floor(x / 20 + EPS)] +
    UP[Math.floor(y / 10 + EPS)] +
    Math.floor((x % 20) / 2 + EPS) +
    Math.floor((y % 10) + EPS) +
    LO[Math.floor((x % 2) * 12 + EPS)] +
    LO[Math.floor((y % 1) * 24 + EPS)]
  );
}

const isInt = (v) => typeof v === "number" && Number.isInteger(v);
// parseInt truncates toward zero: true value t satisfies trunc(t) === n
const inCell = (n, t) => Math.trunc(t) === n;
const sameSquare = (loc, lat, lon) =>
  typeof loc === "string" &&
  loc.length >= 4 &&
  typeof lat === "number" &&
  typeof lon === "number" &&
  loc.slice(0, 4).toUpperCase() === qth(lat, lon).slice(0, 4);

async function main() {
  const env = loadEnv();
  await mongoose.connect(env.MONGODB_URI);
  const qsos = mongoose.connection.db.collection("qsos");

  const truncated = await qsos
    .find({
      fromStationLat: { $type: "number" },
      $expr: {
        $and: [
          { $eq: ["$fromStationLat", { $trunc: "$fromStationLat" }] },
          { $eq: ["$fromStationLon", { $trunc: "$fromStationLon" }] },
        ],
      },
    })
    .toArray();

  // sibling coords per station+event
  const siblingCache = new Map();
  async function siblingCoords(q) {
    const k = `${q.fromStation}|${q.event}`;
    if (!siblingCache.has(k)) {
      const sibs = await qsos
        .find(
          {
            fromStation: q.fromStation,
            event: q.event,
            fromStationLat: { $type: "number" },
          },
          { projection: { fromStationLat: 1, fromStationLon: 1 } },
        )
        .toArray();
      const counts = new Map();
      for (const s of sibs) {
        if (isInt(s.fromStationLat) && isInt(s.fromStationLon)) continue;
        const key = `${s.fromStationLat},${s.fromStationLon}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      siblingCache.set(
        k,
        ranked.map(([c]) => c.split(",").map(Number)),
      );
    }
    return siblingCache
      .get(k)
      .find(
        ([lat, lon]) =>
          inCell(q.fromStationLat, lat) && inCell(q.fromStationLon, lon),
      );
  }

  const geoCache = new Map();
  async function geocode(address) {
    if (geoCache.has(address)) return geoCache.get(address);
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", address);
    url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);
    const res = await fetch(url);
    const data = await res.json();
    let out = null;
    if (data.status === "OK" && data.results?.length) {
      const { lat, lng } = data.results[0].geometry.location;
      out = [lat, lng];
    } else if (data.status !== "ZERO_RESULTS") {
      throw new Error(`Geocoding failed: ${data.status}`);
    }
    geoCache.set(address, out);
    return out;
  }

  const plan = [];
  const stats = {
    truncated: truncated.length,
    sibling: 0,
    geocode: 0,
    unfixable: 0,
    locatorFixed: 0,
  };
  for (const q of truncated) {
    let method = null;
    let coords = await siblingCoords(q);
    if (coords) method = "sibling";
    if (!coords && q.fromStationCity) {
      const addr = [q.fromStationCity, q.fromStationProvince]
        .filter(Boolean)
        .join(", ");
      const g = await geocode(addr);
      if (
        g &&
        inCell(q.fromStationLat, g[0]) &&
        inCell(q.fromStationLon, g[1])
      ) {
        coords = g;
        method = "geocode";
      }
    }
    if (!coords) {
      stats.unfixable++;
      continue;
    }
    stats[method]++;
    const set = { fromStationLat: coords[0], fromStationLon: coords[1] };
    // locator: contacted station's grid (bug 2) or derived from truncated coords
    const newLoc = qth(coords[0], coords[1]);
    if (String(q.locator || "").toUpperCase() !== newLoc.toUpperCase()) {
      set.locator = newLoc;
      stats.locatorFixed++;
    }
    plan.push({
      _id: q._id,
      method,
      before: {
        fromStationLat: q.fromStationLat,
        fromStationLon: q.fromStationLon,
        locator: q.locator,
        city: q.fromStationCity,
      },
      set,
    });
  }

  // bug 2 on QSOs whose coords are fine: locator == contacted station's grid
  const wrongLoc = await qsos
    .find({
      locator: { $type: "string" },
      fromStationLat: { $type: "number" },
      toStationLat: { $type: "number" },
    })
    .toArray();
  let locOnly = 0;
  for (const q of wrongLoc) {
    if (isInt(q.fromStationLat) && isInt(q.fromStationLon)) continue;
    if (sameSquare(q.locator, q.fromStationLat, q.fromStationLon)) continue;
    if (!sameSquare(q.locator, q.toStationLat, q.toStationLon)) continue;
    locOnly++;
    plan.push({
      _id: q._id,
      method: "locator-only",
      before: { locator: q.locator },
      set: { locator: qth(q.fromStationLat, q.fromStationLon) },
    });
  }
  stats.locatorOnly = locOnly;

  fs.writeFileSync(
    "qso-coordfix-plan.json",
    JSON.stringify({ stats, plan }, null, 1),
  );
  console.log(JSON.stringify(stats));
  console.log("plan written to", path.resolve("qso-coordfix-plan.json"));

  if (APPLY && plan.length) {
    const ids = plan.map((p) => p._id);
    const originals = await qsos.find({ _id: { $in: ids } }).toArray();
    const backup = mongoose.connection.db.collection(BACKUP);
    if ((await backup.countDocuments()) > 0)
      throw new Error(`${BACKUP} already has docs, refusing to overwrite`);
    await backup.insertMany(originals);
    const r = await qsos.bulkWrite(
      plan.map((p) => ({
        updateOne: { filter: { _id: p._id }, update: { $set: p.set } },
      })),
    );
    console.log(
      `APPLIED: matched ${r.matchedCount}, modified ${r.modifiedCount}; originals in ${BACKUP}`,
    );
  } else if (!APPLY) {
    console.log("dry run, nothing written (pass --apply)");
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(String(e?.message || e).replace(/mongodb:\/\/\S+/g, "***"));
  process.exit(1);
});
