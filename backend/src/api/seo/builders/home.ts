import { getBlogPosts, getEvents } from "../data";
import { BuiltPage } from "../types";
import { withCard } from "../utils/card";
import { absoluteUrl, footer, SITE_NAME } from "../utils/text";
import { blogListItem } from "./blog";
import { eventListItem, pickNextEvents } from "./event";

export const SITE_SUMMARY =
  "VHF e Superiori è la comunità radioamatoriale italiana che organizza il Radio Flash Mob mensile sulle bande VHF e superiori.";

const INTRO =
  "VHF e Superiori è un gruppo di radioamatori italiani che promuove l'attività sulle bande VHF e superiori (UHF, SHF) con il Radio Flash Mob, un evento mensile che non è una gara ma ha lo scopo di aumentare il numero di stazioni operanti con uno spirito partecipativo e non competitivo. Ispirato al \"flash mob\", fa incontrare via radio più persone possibile per poco tempo. Le stazioni attivatrici ricevono richieste di contatto da tutta Italia e inviano la eQSL di conferma tramite il sito; vengono poi pubblicati i dati dei partecipanti e dei contatti, con classifiche per cacciatori e attivatori. Il sito ospita anche l'elenco dei beacon, il blog e una sezione social per condividere foto e video.";

export async function homeMarkdown(): Promise<string> {
  const [events, posts] = await Promise.all([getEvents(), getBlogPosts(10)]);
  const next = pickNextEvents(events, 5);
  return [
    `# ${SITE_NAME} - Flash Mob Radioamatoriale`,
    INTRO,
    "## Prossimi eventi",
    next.length
      ? next.map(eventListItem).join("\n")
      : "Nessun evento in programma.",
    "## Ultimi articoli del blog",
    posts.length
      ? posts.map(blogListItem).join("\n")
      : "Nessun articolo pubblicato.",
    "## Sezioni del sito",
    [
      `- [Blog](${absoluteUrl("/blog")})`,
      `- [Beacon](${absoluteUrl("/beacon")})`,
      `- [Social](${absoluteUrl("/social")})`,
      `- [Classifiche](${absoluteUrl("/rankings")})`,
      `- [Donazioni](${absoluteUrl("/donazioni")})`,
    ].join("\n"),
    footer(absoluteUrl("/")),
  ].join("\n\n");
}

export async function buildHome(): Promise<BuiltPage> {
  return withCard(
    {
      title: `${SITE_NAME} - Flash Mob Radioamatoriale`,
      description: SITE_SUMMARY,
      type: "website",
      canonical: absoluteUrl("/"),
      markdown: await homeMarkdown(),
    },
    {
      title: "Radio Flash Mob radioamatoriale",
      subtitle: "Il flash mob mensile sulle bande VHF e superiori",
    },
  );
}
