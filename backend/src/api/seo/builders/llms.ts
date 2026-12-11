import { getBlogPosts, getEvents } from "../data";
import { absoluteUrl, formatDate, mdLabel, SITE_NAME } from "../utils/text";
import { beaconListMarkdown } from "./beacon";
import { blogPostMarkdown } from "./blog";
import { eventMarkdown, pickNextEvents } from "./event";
import { homeMarkdown, SITE_SUMMARY } from "./home";

const md = (path: string) => absoluteUrl(`${path}.md`);

/** llmstxt.org index: curated links to the markdown versions of pages. */
export async function buildLlmsTxt(): Promise<string> {
  const [events, posts] = await Promise.all([getEvents(), getBlogPosts(10)]);
  const nextEvents = pickNextEvents(events, 5);
  return [
    `# ${SITE_NAME}`,
    `> ${SITE_SUMMARY}`,
    "Il sito pubblica il calendario del Radio Flash Mob, le classifiche, l'elenco dei beacon radioamatoriali, un blog e una sezione social. I contenuti sono in italiano. Ogni pagina è disponibile anche in Markdown aggiungendo `.md` al percorso.",
    [
      "## Pagine principali",
      `- [Home](${md("/index")}): presentazione dell'associazione, prossimi eventi e ultimi articoli`,
      `- [Blog](${md("/blog")}): elenco degli articoli`,
      `- [Beacon](${md("/beacon")}): elenco dei beacon radioamatoriali censiti`,
      `- [Social](${md("/social")}): ultimi post della comunità`,
      `- [Donazioni](${absoluteUrl("/donazioni")}): come sostenere il progetto`,
    ].join("\n"),
    [
      "## Eventi",
      ...(nextEvents.length
        ? nextEvents.map(
            (e) =>
              `- [${mdLabel(e.name)}](${md(`/event/${e._id}`)}): ${formatDate(e.date)}, banda ${e.band}`,
          )
        : ["- Nessun evento in programma"]),
    ].join("\n"),
    [
      "## Ultimi articoli",
      ...(posts.length
        ? posts.map((p) => `- [${mdLabel(p.title)}](${md(`/blog/${p._id}`)})`)
        : ["- Nessun articolo pubblicato"]),
    ].join("\n"),
    [
      "## Documenti",
      `- [Regolamento Flash Mob 2026](${absoluteUrl("/docs/Regolamento_FLASH_MOB_2026.pdf")}): regolamento ufficiale (PDF)`,
    ].join("\n"),
    [
      "## Optional",
      `- [Contenuto completo](${absoluteUrl("/llms-full.txt")}): home, eventi, articoli e beacon in un unico file Markdown`,
    ].join("\n"),
  ].join("\n\n");
}

/** Home + all events + all blog posts + beacons, in one file. */
export async function buildLlmsFull(): Promise<string> {
  const [home, events, posts, beacons] = await Promise.all([
    homeMarkdown(),
    getEvents(),
    getBlogPosts(),
    beaconListMarkdown(),
  ]);
  return [
    home,
    ...events.map(eventMarkdown),
    ...posts.map(blogPostMarkdown),
    beacons,
  ].join("\n\n---\n\n");
}
