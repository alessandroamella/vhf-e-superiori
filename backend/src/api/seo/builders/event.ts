import { EventData, getEvent } from "../data";
import { BuiltPage, SeoNotFound } from "../types";
import { withCard } from "../utils/card";
import {
  absoluteUrl,
  footer,
  formatDate,
  mdLabel,
  pageTitle,
  stripHtml,
  toDescription,
} from "../utils/text";

export const eventUrl = (id: string) => absoluteUrl(`/event/${id}`);

export function eventListItem(e: EventData): string {
  return `- [${mdLabel(e.name)}](${eventUrl(e._id)}) - ${formatDate(e.date)}, banda ${e.band}`;
}

const freqs = (e: EventData) =>
  e.frequenciesMhz?.length ? e.frequenciesMhz.join(", ") : "";

export function eventMarkdown(e: EventData): string {
  const lines = [
    `- Data: ${formatDate(e.date)}`,
    `- Banda: ${e.band}`,
    freqs(e) ? `- Frequenze (MHz): ${freqs(e)}` : "",
    `- Iscrizione stazioni attivatrici: dal ${formatDate(e.joinStart, true)} al ${formatDate(e.joinDeadline, true)}`,
  ].filter(Boolean);
  return [
    `# ${mdLabel(e.name)}`,
    lines.join("\n"),
    e.logoUrl ? `![Locandina](${absoluteUrl(e.logoUrl)})` : "",
    e.description
      ? stripHtml(e.description)
          .replace(/\n{3,}/g, "\n\n")
          .trim()
      : "",
    footer(eventUrl(e._id)),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function buildEvent(id: string): Promise<BuiltPage> {
  const e = await getEvent(id);
  if (!e) throw new SeoNotFound();
  const base = `${e.name}: ${formatDate(e.date)}, banda ${e.band}${freqs(e) ? ` (${freqs(e)} MHz)` : ""}.`;
  const desc = e.description
    ? `${base} ${stripHtml(e.description)}`
    : `${base} Evento radioamatoriale di VHF e Superiori.`;
  return withCard(
    {
      title: pageTitle(e.name),
      description: toDescription(desc),
      type: "website",
      canonical: eventUrl(e._id),
      markdown: eventMarkdown(e),
    },
    {
      title: e.name,
      subtitle: [
        formatDate(e.date),
        e.band ? `Banda ${e.band}` : "",
        freqs(e) ? `${freqs(e)} MHz` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      sourceImage: e.logoUrl ? absoluteUrl(e.logoUrl) : undefined,
    },
    e.updatedAt,
  );
}

/** Upcoming events first (ascending); if none, the most recent past ones. */
export function pickNextEvents(events: EventData[], n: number): EventData[] {
  const now = Date.now();
  const upcoming = events.filter((e) => e.date.getTime() >= now).slice(0, n);
  return upcoming.length ? upcoming : events.slice(-n).reverse();
}
