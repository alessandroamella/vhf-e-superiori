import { isValidObjectId } from "../data";
import { BuiltPage, PageMeta, SeoNotFound } from "../types";
import { buildBeacon, buildBeaconList } from "./beacon";
import { buildBlogList, buildBlogPost } from "./blog";
import { buildEvent } from "./event";
import { buildHome } from "./home";
import { buildPost, buildProfile, buildSocialList } from "./social";

export class SeoBadId extends Error {}

const withId =
  (fn: (id: string) => Promise<BuiltPage>) =>
  (id: string): Promise<BuiltPage> => {
    if (!isValidObjectId(id) || id.length !== 24) throw new SeoBadId();
    return fn(id);
  };

/** Normalizes a pathname: no query/hash, no trailing slash, no ".md". */
export function normalizePath(raw: string): string {
  let p = raw.split(/[?#]/)[0] ?? "";
  try {
    p = decodeURIComponent(p);
  } catch {
    return "";
  }
  p = p.replace(/\.md$/i, "").replace(/\/+$/, "");
  if (p === "" || p === "/index") return "/";
  return p.startsWith("/") ? p : `/${p}`;
}

const STATIC: Record<string, () => Promise<BuiltPage>> = {
  "/": buildHome,
  "/blog": buildBlogList,
  "/beacon": buildBeaconList,
  "/social": buildSocialList,
};

const RESERVED = new Set(["editor", "edit", "new", "map"]);

export async function buildPageWithCard(rawPath: string): Promise<BuiltPage> {
  const path = normalizePath(rawPath);
  const fixed = STATIC[path];
  if (fixed) return fixed();

  const m = /^\/(blog|event|beacon|social|u)\/([^/]+)$/.exec(path);
  if (!m || RESERVED.has(m[2])) throw new SeoNotFound();
  const [, kind, id] = m;
  switch (kind) {
    case "blog":
      return withId(buildBlogPost)(id);
    case "event":
      return withId(buildEvent)(id);
    case "beacon":
      return withId(buildBeacon)(id);
    case "social":
      return withId(buildPost)(id);
    default:
      return buildProfile(id);
  }
}

/** Page JSON (without the internal card data). */
export async function buildPage(rawPath: string): Promise<PageMeta> {
  const { card: _card, ...page } = await buildPageWithCard(rawPath);
  return page;
}
