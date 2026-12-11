import { getBeacons, getBlogPosts, getEvents, getPublicPosts } from "../data";
import { absoluteUrl, escapeXml } from "../utils/text";

type Entry = { loc: string; lastmod?: Date };

export async function buildSitemap(): Promise<string> {
  const [posts, events, beacons, social] = await Promise.all([
    getBlogPosts(),
    getEvents(),
    getBeacons(),
    getPublicPosts(1000),
  ]);
  const entries: Entry[] = [
    ...["/", "/blog", "/beacon", "/social", "/rankings", "/donazioni"].map(
      (p) => ({ loc: absoluteUrl(p) }),
    ),
    ...posts.map((p) => ({
      loc: absoluteUrl(`/blog/${p._id}`),
      lastmod: p.updatedAt,
    })),
    ...events.map((e) => ({
      loc: absoluteUrl(`/event/${e._id}`),
      lastmod: e.updatedAt,
    })),
    ...beacons.map((b) => ({
      loc: absoluteUrl(`/beacon/${b._id}`),
      lastmod: b.updatedAt,
    })),
    ...social.map((p) => ({
      loc: absoluteUrl(`/social/${p._id}`),
      lastmod: p.updatedAt,
    })),
  ];
  const urls = entries.map(
    (e) =>
      `  <url><loc>${escapeXml(e.loc)}</loc>${
        e.lastmod ? `<lastmod>${e.lastmod.toISOString()}</lastmod>` : ""
      }</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
