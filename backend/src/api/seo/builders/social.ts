import { getProfile, getPublicPost, getPublicPosts, PostData } from "../data";
import { PageMeta, SeoNotFound } from "../types";
import {
  absoluteUrl,
  footer,
  formatDate,
  mdLabel,
  pageTitle,
  toDescription,
} from "../utils/text";

export const postUrl = (id: string) => absoluteUrl(`/social/${id}`);

const short = (s: string) => toDescription(s, 80);

export function postListItem(p: PostData): string {
  const by = p.author ? `${p.author}: ` : "";
  return `- [${mdLabel(`${by}${short(p.description)}`)}](${postUrl(p._id)})${p.createdAt ? ` (${formatDate(p.createdAt)})` : ""}`;
}

export async function buildSocialList(): Promise<PageMeta> {
  const posts = await getPublicPosts(30);
  const canonical = absoluteUrl("/social");
  const img = posts.find((p) => p.pictures.length)?.pictures[0];
  return {
    title: pageTitle("Social"),
    description:
      "Le ultime foto e i video condivisi dai radioamatori della comunità VHF e Superiori.",
    image: img ? absoluteUrl(img) : undefined,
    type: "website",
    canonical,
    markdown: [
      "# Social",
      posts.length
        ? posts.map(postListItem).join("\n")
        : "Nessun post pubblicato.",
      footer(canonical),
    ].join("\n\n"),
  };
}

export async function buildPost(id: string): Promise<PageMeta> {
  const p = await getPublicPost(id);
  if (!p) throw new SeoNotFound();
  const canonical = postUrl(p._id);
  const title = p.author
    ? `Post di ${p.author}: ${short(p.description)}`
    : `Post: ${short(p.description)}`;
  const lines = [
    p.author ? `Autore: ${p.author}` : "",
    p.createdAt ? `Data: ${formatDate(p.createdAt)}` : "",
  ].filter(Boolean);
  return {
    title: pageTitle(title),
    description: toDescription(p.description),
    image: p.pictures[0] ? absoluteUrl(p.pictures[0]) : undefined,
    type: "article",
    canonical,
    markdown: [
      `# ${mdLabel(title)}`,
      lines.join(" | "),
      p.description,
      ...p.pictures.map((u, i) => `![Foto ${i + 1}](${absoluteUrl(u)})`),
      ...p.videos.map((u, i) => `[Video ${i + 1}](${absoluteUrl(u)})`),
      footer(canonical),
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

export async function buildProfile(callsign: string): Promise<PageMeta> {
  const u = await getProfile(callsign);
  if (!u) throw new SeoNotFound();
  const posts = await getPublicPosts(30, u._id);
  const canonical = absoluteUrl(`/u/${encodeURIComponent(u.callsign)}`);
  const img = posts.find((p) => p.pictures.length)?.pictures[0];
  return {
    title: pageTitle(`${u.callsign} - ${u.name}`),
    description: toDescription(
      `Profilo del radioamatore ${u.callsign} (${u.name}) sulla comunità VHF e Superiori. Post pubblicati: ${posts.length}.`,
    ),
    image: img ? absoluteUrl(img) : undefined,
    type: "website",
    canonical,
    markdown: [
      `# ${u.callsign} - ${mdLabel(u.name)}`,
      "## Post pubblici",
      posts.length
        ? posts.map(postListItem).join("\n")
        : "Nessun post pubblicato.",
      footer(canonical),
    ].join("\n\n"),
  };
}
