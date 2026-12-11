import { BlogData, getBlogPost, getBlogPosts } from "../data";
import { BuiltPage, SeoNotFound } from "../types";
import { withCard } from "../utils/card";
import {
  absoluteUrl,
  footer,
  formatDate,
  mdLabel,
  pageTitle,
  stripHtml,
  stripMarkdown,
  toDescription,
} from "../utils/text";

export const blogUrl = (id: string) => absoluteUrl(`/blog/${id}`);

export function blogListItem(b: BlogData): string {
  const date = b.createdAt ? ` (${formatDate(b.createdAt)})` : "";
  return `- [${mdLabel(b.title)}](${blogUrl(b._id)})${date}`;
}

export function blogPostMarkdown(b: BlogData): string {
  const canonical = blogUrl(b._id);
  const meta = [
    b.author ? `Autore: ${b.author}` : "",
    b.createdAt ? `Data: ${formatDate(b.createdAt)}` : "",
    b.tags.length ? `Tag: ${b.tags.join(", ")}` : "",
  ].filter(Boolean);
  return [
    `# ${mdLabel(b.title)}`,
    meta.join(" | "),
    b.image ? `![${mdLabel(b.title)}](${absoluteUrl(b.image)})` : "",
    stripHtml(b.contentMd).trim(),
    footer(canonical),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function buildBlogPost(id: string): Promise<BuiltPage> {
  const b = await getBlogPost(id);
  if (!b) throw new SeoNotFound();
  return withCard(
    {
      title: pageTitle(b.title),
      description: toDescription(stripMarkdown(b.contentMd)),
      type: "article",
      canonical: blogUrl(b._id),
      markdown: blogPostMarkdown(b),
    },
    {
      title: b.title,
      subtitle: [b.author, b.createdAt ? formatDate(b.createdAt) : ""]
        .filter(Boolean)
        .join(" · "),
      sourceImage: b.image ? absoluteUrl(b.image) : undefined,
    },
    b.updatedAt,
  );
}

export async function buildBlogList(): Promise<BuiltPage> {
  const posts = await getBlogPosts();
  const canonical = absoluteUrl("/blog");
  const listImg = posts.find((p) => p.image)?.image;
  return withCard(
    {
      title: pageTitle("Blog"),
      description:
        "Il blog di VHF e Superiori: notizie, resoconti e approfondimenti dalla comunità radioamatoriale.",
      type: "website",
      canonical,
      markdown: [
        "# Blog",
        posts.length
          ? posts.map(blogListItem).join("\n")
          : "Nessun articolo pubblicato.",
        footer(canonical),
      ].join("\n\n"),
    },
    {
      title: "Blog",
      subtitle: "Notizie, resoconti e approfondimenti dalla comunità",
      sourceImage: listImg ? absoluteUrl(listImg) : undefined,
    },
  );
}
