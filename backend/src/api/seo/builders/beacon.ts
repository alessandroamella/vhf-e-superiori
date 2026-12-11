import { BeaconData, getBeacon, getBeacons } from "../data";
import { PageMeta, SeoNotFound } from "../types";
import {
  absoluteUrl,
  footer,
  mdLabel,
  pageTitle,
  toDescription,
} from "../utils/text";

export const beaconUrl = (id: string) => absoluteUrl(`/beacon/${id}`);

const fmtFreq = (mhz: number) => `${Number(mhz.toFixed(4))} MHz`;

export function beaconListItem(b: BeaconData): string {
  return `- [${mdLabel(b.callsign)}](${beaconUrl(b._id)}) - ${fmtFreq(b.frequency)}, ${mdLabel(b.qthStr)} (${b.locator})`;
}

export function beaconMarkdown(b: BeaconData): string {
  const lines = [
    `- Nominativo: ${b.callsign}`,
    b.name ? `- Nome: ${b.name}` : "",
    `- Frequenza: ${fmtFreq(b.frequency)}`,
    `- Modo: ${b.mode}`,
    `- Località: ${b.qthStr}`,
    `- Locator: ${b.locator}`,
    `- Altezza s.l.m.: ${b.hamsl} m`,
    `- Antenna: ${b.antenna}`,
    `- Direzione antenna (QTF): ${b.qtf}`,
    `- Potenza: ${b.power} W`,
    b.owner ? `- Proprietario: ${b.owner}` : "",
  ].filter(Boolean);
  return [
    `# Beacon ${mdLabel(b.callsign)}`,
    lines.join("\n"),
    footer(beaconUrl(b._id)),
  ].join("\n\n");
}

export async function buildBeacon(id: string): Promise<PageMeta> {
  const b = await getBeacon(id);
  if (!b) throw new SeoNotFound();
  return {
    title: pageTitle(`Beacon ${b.callsign}`),
    description: toDescription(
      `Beacon ${b.callsign} su ${fmtFreq(b.frequency)}, ${b.qthStr} (${b.locator}), ${b.power} W, antenna ${b.antenna}.`,
    ),
    type: "website",
    canonical: beaconUrl(b._id),
    markdown: beaconMarkdown(b),
  };
}

export async function beaconListMarkdown(): Promise<string> {
  const beacons = await getBeacons();
  return [
    "# Beacon",
    beacons.length
      ? beacons.map(beaconListItem).join("\n")
      : "Nessun beacon censito.",
    footer(absoluteUrl("/beacon")),
  ].join("\n\n");
}

export async function buildBeaconList(): Promise<PageMeta> {
  const beacons = await getBeacons();
  return {
    title: pageTitle("Beacon"),
    description: toDescription(
      `Elenco dei ${beacons.length} beacon radioamatoriali censiti da VHF e Superiori, con frequenza, locator e caratteristiche.`,
    ),
    type: "website",
    canonical: absoluteUrl("/beacon"),
    markdown: await beaconListMarkdown(),
  };
}
