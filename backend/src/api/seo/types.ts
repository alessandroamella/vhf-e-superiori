export type PageMeta = {
  title: string;
  description: string;
  image?: string;
  type: "website" | "article";
  canonical: string;
  markdown: string;
};

export class SeoNotFound extends Error {}
