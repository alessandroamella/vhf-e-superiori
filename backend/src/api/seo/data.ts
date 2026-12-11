import { isValidObjectId } from "mongoose";
import { User } from "../auth/models";
import { Beacon, BeaconProperties } from "../beacon/models";
import { BlogPost } from "../blog/models";
import Event from "../event/models";
import { BasePost } from "../post/models";

// Only data that the public (anonymous) API routes already expose.

export { isValidObjectId };

export type BlogData = {
  _id: string;
  title: string;
  contentMd: string;
  tags: string[];
  image?: string;
  author?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

type BlogRow = {
  _id: { toString(): string };
  title: string;
  contentMd: string;
  tags?: string[];
  image?: string;
  fromUser?: { callsign?: string } | null;
  createdAt?: Date;
  updatedAt?: Date;
};

const toBlog = (b: BlogRow): BlogData => ({
  _id: b._id.toString(),
  title: b.title,
  contentMd: b.contentMd,
  tags: [...(b.tags ?? [])],
  image: b.image || undefined,
  author: b.fromUser?.callsign,
  createdAt: b.createdAt,
  updatedAt: b.updatedAt,
});

export async function getBlogPosts(limit?: number): Promise<BlogData[]> {
  const q = BlogPost.find({}, { fileContents: 0, comments: 0 })
    .sort({ createdAt: -1 })
    .populate({ path: "fromUser", select: "callsign" });
  if (limit) q.limit(limit);
  const rows = (await q.lean()) as unknown as BlogRow[];
  return rows.map(toBlog);
}

export async function getBlogPost(id: string): Promise<BlogData | null> {
  const row = (await BlogPost.findOne(
    { _id: id },
    { fileContents: 0, comments: 0 },
  )
    .populate({ path: "fromUser", select: "callsign" })
    .lean()) as unknown as BlogRow | null;
  return row ? toBlog(row) : null;
}

export type EventData = {
  _id: string;
  name: string;
  description?: string; // HTML
  band: string;
  frequenciesMhz?: number[];
  date: Date;
  joinStart: Date;
  joinDeadline: Date;
  logoUrl?: string;
  updatedAt?: Date;
};

type EventRow = Omit<EventData, "_id"> & { _id: { toString(): string } };

const toEvent = (e: EventRow): EventData => ({
  _id: e._id.toString(),
  name: e.name,
  description: e.description,
  band: e.band,
  frequenciesMhz: e.frequenciesMhz,
  date: e.date,
  joinStart: e.joinStart,
  joinDeadline: e.joinDeadline,
  logoUrl: e.logoUrl,
  updatedAt: e.updatedAt,
});

const EVENT_PROJECTION = {
  name: 1,
  description: 1,
  band: 1,
  frequenciesMhz: 1,
  date: 1,
  joinStart: 1,
  joinDeadline: 1,
  logoUrl: 1,
  updatedAt: 1,
};

// A debug event is dated in 2040: the frontend hides events at or after this date
// (see frontend/src/homepage/index.jsx), so keep them out of SEO/LLM output too.
const DEBUG_EVENTS_FROM = new Date("2040-01-01T00:00:00Z");

/** All public events, ascending by date (as the public events route). */
export async function getEvents(): Promise<EventData[]> {
  const rows = (await Event.find(
    { date: { $lt: DEBUG_EVENTS_FROM } },
    EVENT_PROJECTION,
  )
    .sort({ date: 1 })
    .lean()) as unknown as EventRow[];
  return rows.map(toEvent);
}

export async function getEvent(id: string): Promise<EventData | null> {
  const row = (await Event.findOne(
    { _id: id, date: { $lt: DEBUG_EVENTS_FROM } },
    EVENT_PROJECTION,
  ).lean()) as unknown as EventRow | null;
  return row ? toEvent(row) : null;
}

export type BeaconData = {
  _id: string;
  callsign: string;
  owner?: string;
  name?: string;
  frequency: number;
  qthStr: string;
  locator: string;
  hamsl: number;
  antenna: string;
  mode: string;
  qtf: string;
  power: number;
  updatedAt?: Date;
};

type BeaconPropRow = {
  forBeacon: { toString(): string };
  name?: string;
  frequency: number;
  qthStr: string;
  locator: string;
  hamsl: number;
  antenna: string;
  mode: string;
  qtf: string;
  power: number;
  editDate?: Date;
};

const PROP_PROJECTION = {
  forBeacon: 1,
  name: 1,
  frequency: 1,
  qthStr: 1,
  locator: 1,
  hamsl: 1,
  antenna: 1,
  mode: 1,
  qtf: 1,
  power: 1,
  editDate: 1,
};

export async function getBeacons(): Promise<BeaconData[]> {
  const beacons = await Beacon.find().sort("callsign").lean();
  const props = (await BeaconProperties.find(
    { forBeacon: { $in: beacons.map((b) => b._id) } },
    PROP_PROJECTION,
  )
    .sort({ editDate: -1 })
    .lean()) as unknown as BeaconPropRow[];
  const latest = new Map<string, BeaconPropRow>();
  for (const p of props) {
    const k = p.forBeacon.toString();
    if (!latest.has(k)) latest.set(k, p);
  }
  const out: BeaconData[] = [];
  for (const b of beacons) {
    const p = latest.get(b._id.toString());
    if (!p) continue; // public routes error out on beacons without properties
    out.push({
      _id: b._id.toString(),
      callsign: b.callsign,
      owner: b.owner || undefined,
      name: p.name,
      frequency: p.frequency,
      qthStr: p.qthStr,
      locator: p.locator,
      hamsl: p.hamsl,
      antenna: p.antenna,
      mode: p.mode,
      qtf: p.qtf,
      power: p.power,
      updatedAt: p.editDate,
    });
  }
  return out.sort((a, b) => a.frequency - b.frequency);
}

export async function getBeacon(id: string): Promise<BeaconData | null> {
  const b = await Beacon.findOne({ _id: id }).lean();
  if (!b) return null;
  const p = (await BeaconProperties.findOne(
    { forBeacon: b._id },
    PROP_PROJECTION,
  )
    .sort({ editDate: -1 })
    .lean()) as unknown as BeaconPropRow | null;
  if (!p) return null;
  return {
    _id: b._id.toString(),
    callsign: b.callsign,
    owner: b.owner || undefined,
    name: p.name,
    frequency: p.frequency,
    qthStr: p.qthStr,
    locator: p.locator,
    hamsl: p.hamsl,
    antenna: p.antenna,
    mode: p.mode,
    qtf: p.qtf,
    power: p.power,
    updatedAt: p.editDate,
  };
}

export type PostData = {
  _id: string;
  description: string;
  pictures: string[];
  videos: string[];
  author?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

type PostRow = {
  _id: { toString(): string };
  description: string;
  pictures?: string[];
  videos?: string[];
  fromUser?: { callsign?: string } | null;
  createdAt?: Date;
  updatedAt?: Date;
};

const toPost = (p: PostRow): PostData => ({
  _id: p._id.toString(),
  description: p.description,
  pictures: p.pictures ?? [],
  videos: p.videos ?? [],
  author: p.fromUser?.callsign,
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

// same visibility filter as the public post routes
const PUBLIC_POST = { isProcessing: false, hidden: false };

export async function getPublicPosts(
  limit: number,
  fromUser?: string,
): Promise<PostData[]> {
  const rows = (await BasePost.find(
    { ...PUBLIC_POST, ...(fromUser ? { fromUser } : {}) },
    {
      description: 1,
      pictures: 1,
      videos: 1,
      fromUser: 1,
      createdAt: 1,
      updatedAt: 1,
    },
  )
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate({ path: "fromUser", select: "callsign" })
    .lean()) as unknown as PostRow[];
  return rows.map(toPost);
}

export async function getPublicPost(id: string): Promise<PostData | null> {
  const row = (await BasePost.findOne(
    { _id: id, ...PUBLIC_POST },
    {
      description: 1,
      pictures: 1,
      videos: 1,
      fromUser: 1,
      createdAt: 1,
      updatedAt: 1,
    },
  )
    .populate({ path: "fromUser", select: "callsign" })
    .lean()) as unknown as PostRow | null;
  // the public route also refuses posts whose author no longer exists
  return row?.fromUser ? toPost(row) : null;
}

export type ProfileData = {
  _id: string;
  callsign: string;
  name: string;
};

export async function getProfile(
  callsign: string,
): Promise<ProfileData | null> {
  const u = await User.findOne(
    { callsign: callsign.toUpperCase() },
    { callsign: 1, name: 1 },
  ).lean();
  return u
    ? { _id: u._id.toString(), callsign: u.callsign, name: u.name }
    : null;
}
