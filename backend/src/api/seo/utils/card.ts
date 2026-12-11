import { createHash } from "node:crypto";
import { BuiltPage, CardData, PageMeta } from "../types";
import { baseUrl } from "./text";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
/** Bump when the card design changes, to bust social caches. */
const DESIGN_VERSION = "1";

export function cardVersion(card: CardData, updatedAt?: Date): string {
  return createHash("sha1")
    .update(
      [
        DESIGN_VERSION,
        card.title,
        card.subtitle ?? "",
        card.sourceImage ?? "",
        updatedAt?.toISOString() ?? "",
      ].join("\u0000"),
    )
    .digest("hex")
    .slice(0, 10);
}

/** Adds the generated card URL fields to a page built by a builder. */
export function withCard(
  page: Omit<PageMeta, "image" | "imageWidth" | "imageHeight" | "imageAlt">,
  card: CardData,
  updatedAt?: Date,
): BuiltPage {
  let path = "/";
  try {
    path = new URL(page.canonical).pathname || "/";
  } catch {
    // keep "/"
  }
  const v = cardVersion(card, updatedAt);
  return {
    ...page,
    image: `${baseUrl()}/api/seo/og.png?path=${encodeURIComponent(path)}&v=${v}`,
    imageWidth: CARD_WIDTH,
    imageHeight: CARD_HEIGHT,
    imageAlt: card.title,
    card,
  };
}
