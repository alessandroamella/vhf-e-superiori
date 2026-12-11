export type PageMeta = {
  title: string;
  description: string;
  /** Generated 1200x630 social card URL (always present). */
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  type: "website" | "article";
  canonical: string;
  markdown: string;
};

/** Data used to render the social card; never exposed in the page JSON. */
export type CardData = {
  title: string;
  subtitle?: string;
  /** Absolute URL of the raw source image (poster, photo...). */
  sourceImage?: string;
};

export type BuiltPage = PageMeta & { card: CardData };

export class SeoNotFound extends Error {}
