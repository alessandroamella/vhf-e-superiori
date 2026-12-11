import path from "node:path";
import sharp, { OverlayOptions } from "sharp";
import { envs } from "../../../shared/envs";
import { logger } from "../../../shared/logger";
import { CardData } from "../types";
import { CARD_HEIGHT, CARD_WIDTH } from "./card";

const FONT_BOLD = () =>
  path.join(process.cwd(), "fonts/PlusJakartaSans-ExtraBold.ttf");
const FONT_REGULAR = () =>
  path.join(process.cwd(), "fonts/PlusJakartaSans-Medium.ttf");
const LOGO = () => path.join(process.cwd(), "assets/logo-card.png");

const PAD = 64;
const IMG_W = 440;
const IMG_GAP = 56;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_TITLE_LINES = 3;

const COLOR_TEXT = "#ffffff";
const COLOR_MUTED = "#c4c8d4";
const COLOR_ACCENT = "#ef4444";

/** Escapes text for use inside Pango markup / XML. */
export function escapeMarkup(s: string): string {
  return Array.from(s)
    .filter((c) => {
      const n = c.codePointAt(0) ?? 0;
      return n === 9 || n === 10 || n === 13 || (n >= 32 && n !== 127);
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type TextOpts = {
  font: "bold" | "regular";
  size: number;
  color: string;
  width: number;
  spacing?: number;
};

async function renderText(text: string, o: TextOpts) {
  const family =
    o.font === "bold" ? "Plus Jakarta Sans ExtraBold" : "Plus Jakarta Sans";
  const markup = `<span font_family="${family}" size="${o.size * 1024}" foreground="${o.color}">${escapeMarkup(text)}</span>`;
  const { data, info } = await sharp({
    text: {
      text: markup,
      fontfile: o.font === "bold" ? FONT_BOLD() : FONT_REGULAR(),
      font: `${family} ${o.size}`,
      width: o.width,
      rgba: true,
      wrap: "word",
      spacing: o.spacing ?? 0,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

/** Renders the title in at most 3 lines, shortening it (with …) if needed. */
async function renderTitle(title: string, size: number, width: number) {
  const lineHeight = size * 1.3;
  let text = title.replace(/\s+/g, " ").trim().slice(0, 300);
  let out = await renderText(text, {
    font: "bold",
    size,
    color: COLOR_TEXT,
    width,
    spacing: -4,
  });
  for (let i = 0; i < 12 && out.height > lineHeight * MAX_TITLE_LINES; i++) {
    const ratio = (lineHeight * MAX_TITLE_LINES) / out.height;
    const cut = Math.max(
      10,
      Math.min(text.length - 1, Math.floor(text.length * ratio * 0.92)),
    );
    text = `${text
      .slice(0, cut)
      .replace(/\s+\S*$/, "")
      .trimEnd()}…`;
    out = await renderText(text, {
      font: "bold",
      size,
      color: COLOR_TEXT,
      width,
      spacing: -4,
    });
  }
  return out;
}

function titleSize(title: string, width: number): number {
  const chars = title.length;
  const narrow = width < 700;
  if (chars <= 28) return narrow ? 66 : 84;
  if (chars <= 60) return narrow ? 54 : 68;
  return narrow ? 44 : 56;
}

function siteHost(): string | null {
  try {
    return new URL(envs.FRONTEND_URL).host.toLowerCase();
  } catch {
    return null;
  }
}

/** Points our own www/bare-domain URLs at FRONTEND_URL's host (the other one only redirects). */
function toSiteHost(raw: string): string {
  const site = siteHost();
  if (!site) return raw;
  try {
    const u = new URL(raw);
    const host = u.host.toLowerCase();
    const bare = site.startsWith("www.") ? site.slice(4) : site;
    if (host === bare || host === `www.${bare}`) {
      u.host = site;
      return u.href;
    }
    return raw;
  } catch {
    return raw;
  }
}

export function isAllowedImageUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.username || u.password) return false;
  const hosts = new Set<string>();
  const site = siteHost();
  if (site) {
    // Accept both the www and the bare domain: old records may use either.
    hosts.add(site);
    hosts.add(site.startsWith("www.") ? site.slice(4) : `www.${site}`);
  }
  const bucket = envs.AWS_BUCKET_NAME;
  hosts.add(`${bucket}.s3.${envs.AWS_REGION}.amazonaws.com`.toLowerCase());
  hosts.add(`${bucket}.s3.amazonaws.com`.toLowerCase());
  return hosts.has(u.host.toLowerCase());
}

async function fetchImage(url: string): Promise<Buffer | null> {
  try {
    if (!isAllowedImageUrl(url)) return null;
    const res = await fetch(toSiteHost(url), {
      signal: AbortSignal.timeout(4000),
      redirect: "error",
    });
    if (!res.ok || !res.body) return null;
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_IMAGE_BYTES) return null;
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      total += chunk.byteLength;
      if (total > MAX_IMAGE_BYTES) return null;
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  } catch {
    return null;
  }
}

async function preparePhoto(
  url: string,
  w: number,
  h: number,
): Promise<Buffer | null> {
  const raw = await fetchImage(url);
  if (!raw) return null;
  try {
    const mask = Buffer.from(
      `<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="28" ry="28" fill="#fff"/></svg>`,
    );
    return await sharp(raw, { failOn: "none", limitInputPixels: 80_000_000 })
      .rotate()
      .resize(w, h, { fit: "cover", position: "attention" })
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}

function backgroundSvg(hasImage: boolean): Buffer {
  const arcs = hasImage
    ? ""
    : [0, 1, 2, 3, 4, 5]
        .map((i) => {
          const r = 120 + i * 85;
          return `<circle cx="1130" cy="640" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="${(0.1 - i * 0.012).toFixed(3)}" stroke-width="${i === 0 ? 4 : 3}"/>`;
        })
        .join("");
  return Buffer.from(`<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#1b1d26"/><stop offset="0.6" stop-color="#2a2d3a"/><stop offset="1" stop-color="#3b2a33"/>
</linearGradient>
<radialGradient id="r" cx="0.92" cy="1.05" r="0.7">
<stop offset="0" stop-color="${COLOR_ACCENT}" stop-opacity="0.28"/><stop offset="1" stop-color="${COLOR_ACCENT}" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<rect width="100%" height="100%" fill="url(#r)"/>
${arcs}
<rect x="0" y="0" width="12" height="${CARD_HEIGHT}" fill="${COLOR_ACCENT}"/>
</svg>`);
}

export async function renderCard(card: CardData): Promise<Buffer> {
  const photo = card.sourceImage
    ? await preparePhoto(card.sourceImage, IMG_W, CARD_HEIGHT - 2 * PAD)
    : null;
  const textW = photo
    ? CARD_WIDTH - PAD * 2 - IMG_W - IMG_GAP
    : CARD_WIDTH - PAD * 2 - 120;

  const layers: OverlayOptions[] = [];

  // header
  const logoMask = Buffer.from(
    '<svg width="56" height="56"><circle cx="28" cy="28" r="28" fill="#fff"/></svg>',
  );
  const logo = await sharp(LOGO())
    .resize(56, 56)
    .composite([{ input: logoMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  layers.push({ input: logo, left: PAD, top: PAD - 4 });
  const brand = await renderText("VHF e Superiori", {
    font: "bold",
    size: 28,
    color: COLOR_TEXT,
    width: textW - 80,
  });
  layers.push({
    input: brand.input,
    left: PAD + 76,
    top: PAD - 4 + Math.round((56 - brand.height) / 2),
  });

  // footer
  const foot = await renderText("vhfesuperiori.eu", {
    font: "bold",
    size: 26,
    color: COLOR_ACCENT,
    width: textW,
  });
  const footTop = CARD_HEIGHT - PAD - foot.height + 4;
  layers.push({ input: foot.input, left: PAD, top: footTop });

  // title + subtitle, vertically centred between header and footer
  const size = titleSize(card.title, textW);
  const title = await renderTitle(card.title, size, textW);
  const sub = card.subtitle ? await renderSubtitle(card.subtitle, textW) : null;
  const gap = 38;
  const blockH = title.height + (sub ? gap + sub.height : 0);
  const areaTop = PAD + 56 + 10;
  const areaBottom = footTop - 10;
  const top = Math.round(
    areaTop + Math.max(0, (areaBottom - areaTop - blockH) / 2),
  );
  layers.push({ input: title.input, left: PAD, top });
  if (sub)
    layers.push({ input: sub.input, left: PAD, top: top + title.height + gap });

  if (photo) {
    layers.push({
      input: photo,
      left: CARD_WIDTH - PAD - IMG_W,
      top: PAD,
    });
  }

  return sharp(backgroundSvg(!!photo))
    .composite(layers)
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();
}

async function renderSubtitle(text: string, width: number) {
  let t = text.replace(/\s+/g, " ").trim().slice(0, 160);
  let out = await renderText(t, {
    font: "regular",
    size: 32,
    color: COLOR_MUTED,
    width,
  });
  for (let i = 0; i < 8 && out.height > 32 * 1.4 * 2; i++) {
    t = `${t
      .slice(0, Math.floor(t.length * 0.75))
      .replace(/\s+\S*$/, "")
      .trimEnd()}…`;
    out = await renderText(t, {
      font: "regular",
      size: 32,
      color: COLOR_MUTED,
      width,
    });
  }
  return out;
}

// ---- LRU cache of rendered cards ----
const MAX_ENTRIES = 100;
const cache = new Map<string, Buffer>();
const inflight = new Map<string, Promise<Buffer>>();

export async function getCard(key: string, card: CardData): Promise<Buffer> {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = renderCard(card)
    .then((buf) => {
      cache.set(key, buf);
      while (cache.size > MAX_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest === undefined) break;
        cache.delete(oldest);
      }
      return buf;
    })
    .catch((err) => {
      logger.error("Error rendering seo card");
      logger.error(err);
      throw err;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
