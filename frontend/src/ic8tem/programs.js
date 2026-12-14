// Free ham radio programs by Costantino Cerrotta IC8TEM (https://ic8tem.github.io/).
// Content taken from his site with his permission. No version numbers or direct
// installer links on purpose: he releases very often, so we link to GitHub's
// "latest release" and to his own program page, which are always current.

export const IC8TEM_SITE = "https://ic8tem.github.io/";

export const IC8TEM_LINKS = {
  site: IC8TEM_SITE,
  github: "https://github.com/ic8tem",
  facebook: "https://www.facebook.com/groups/1675310160982493",
  youtube: "https://www.youtube.com/channel/UCja9zUYk73P9ylNqtt8h73Q",
  kofi: "https://ko-fi.com/ic8tem",
  qrz: "https://www.qrz.com/db/ic8tem",
};

// group "vhf": propagation/forecast tools for VHF and up, shown first
// group "other": the other tools
export const IC8TEM_PROGRAMS = [
  {
    id: "livetropovhf",
    name: "LIVETROPOVHF",
    group: "vhf",
    repo: "LIVETROPOVHF",
    bands: "144 MHz → 10 GHz",
    tagline: {
      it: "Propagazione troposferica in tempo reale",
      en: "Live VHF/UHF tropo propagation",
    },
    description: {
      it: "Propagazione troposferica VHF/UHF in tempo reale da 144 MHz in su: mappe di previsione Hepburn e F5LEN, spot in diretta da DX cluster, RBN, PSKReporter e dai tuoi decodificatori WSJT-X/JTDX/MSHV, e una previsione propria del collegamento tra due stazioni (terreno, diffrazione, troposcatter, condotti).",
      en: "Real-time VHF/UHF tropospheric propagation from 144 MHz up: Hepburn and F5LEN forecast maps, live spots from DX cluster, RBN, PSKReporter and your WSJT-X/JTDX/MSHV decoders, plus its own path forecast between two stations (terrain, diffraction, troposcatter, ducting).",
    },
  },
  {
    id: "e-layer-analyzer",
    name: "E-LAYER ANALYZER",
    group: "vhf",
    repo: "E-LAYER-ANALYZER",
    bands: "28 → 144 MHz",
    tagline: {
      it: "Propagazione VHF via strato E",
      en: "VHF propagation via the E layer",
    },
    description: {
      it: "Sporadico E (anche multi-salto ed extracontinentale), F.A.I., meteor scatter e aurora radio; ionosonde GIRO in diretta e andamento delle nubi Es nel tempo.",
      en: "Sporadic E (including multi-hop and intercontinental), F.A.I., meteor scatter and radio aurora; live GIRO ionosondes and Es clouds over time.",
    },
  },
  {
    id: "ya-ms",
    name: "YA-MS",
    group: "vhf",
    repo: "YA-MS",
    bands: "50 → 432 MHz",
    tagline: { it: "Meteor scatter", en: "Meteor scatter" },
    description: {
      it: "Meteor scatter da 50 a 432 MHz: previsione ed efficienza in diretta degli sciami meteorici sulla tua tratta, puntamenti migliori (Hot A / Hot B), geometria e perdite di tratta, radar meteorici in diretta e spot MS da PSKReporter.",
      en: "Meteor scatter from 50 to 432 MHz: live forecast and efficiency of meteor showers on your path, best aiming (Hot A / Hot B), path geometry and losses, live meteor radar data and MS spots from PSKReporter.",
    },
  },
  {
    id: "yaec",
    name: "YAEC",
    group: "vhf",
    repo: "YAEC",
    bands: "50 MHz → 24 GHz",
    tagline: { it: "Calcolatore EME", en: "EME calculator" },
    description: {
      it: "Per preparare i collegamenti EME: posizione della Luna e finestre comuni con il corrispondente, Doppler, degradazione (DGRD), budget del collegamento per Yagi e parabole, rumore del cielo e del Sole, e il profilo reale del tuo orizzonte con gli orari in cui la Luna sorge e tramonta dietro gli ostacoli.",
      en: "To plan EME contacts: Moon position and common windows with your partner, Doppler, degradation (DGRD), link budget for Yagis and dishes, sky and Sun noise, and your real horizon profile with the times the Moon rises and sets behind obstacles.",
    },
  },
  {
    id: "ya-nec",
    name: "YA-NEC",
    group: "vhf",
    repo: "YA-NEC",
    bands: "0 MHz → µW",
    tagline: {
      it: "Simulatore d'antenna NEC-2",
      en: "NEC-2 antenna simulator",
    },
    description: {
      it: "Simulatore d'antenna NEC-2 per radioamatori: filari, dipoli, direttive HF, Yagi VHF/UHF, stack e G/T, ottimizzatore e terreno reale. Apre i file NEC2, MMANA, AutoEZ/MultiNEC ed EZNEC. Con videocorso.",
      en: "NEC-2 antenna simulator for hams: wire antennas, dipoles, HF beams, VHF/UHF Yagis, stacks and G/T, optimizer and real ground. Opens NEC2, MMANA, AutoEZ/MultiNEC and EZNEC files. Video course included.",
    },
  },
  {
    id: "nbmodes-ic8tem",
    name: "NBMODES-IC8TEM",
    group: "other",
    repo: "NBMODES-IC8TEM",
    bands: "1.8 MHz → QO-100",
    tagline: {
      it: "Modi digitali a banda stretta",
      en: "Narrow-band digital modes",
    },
    description: {
      it: "Versione modificata di WSJT-X 3.3 (non è il WSJT-X ufficiale): FT8/FT4 con decodifica tardiva e reti neurali leggere, MSK144 a doppio motore, FSK441, JT6M, ISCAT e JTMS; ricezione da SDR. Funziona anche su PC vecchi.",
      en: "A modified WSJT-X 3.3 (not the official WSJT-X): FT8/FT4 with a late decoding pass and light neural networks, dual-engine MSK144, FSK441, JT6M, ISCAT and JTMS; SDR input. Runs on old PCs too.",
    },
  },
  {
    id: "ya-gt",
    name: "YA-GT",
    group: "other",
    repo: "ya-gt",
    bands: "HF → 1296 MHz",
    tagline: {
      it: "Spot, log e propagazione sulla mappa",
      en: "Spots, log and propagation on a map",
    },
    description: {
      it: "Chi sente il tuo nominativo e chi senti tu su una mappa del mondo: PSKReporter, Reverse Beacon Network, cluster, le tue decodifiche WSJT-X/JTDX/MSHV; quadrati LoTW, QSO dal log, greyline, aurora e previsioni VOACAP.",
      en: "Who hears your call and who you hear, on a world map: PSKReporter, Reverse Beacon Network, clusters, your WSJT-X/JTDX/MSHV decodes; LoTW grids, logged QSOs, greyline, aurora and VOACAP forecasts.",
    },
  },
  {
    id: "ya-rot",
    name: "YA-ROT",
    group: "other",
    repo: "YA-ROT",
    bands: "0 MHz → µW",
    tagline: {
      it: "Rotore d'antenna con mappa azimutale",
      en: "Antenna rotator with azimuthal map",
    },
    description: {
      it: "Controllo del rotore da una mappa azimutale centrata sul tuo locatore: doppio clic e l'antenna gira. Prosistel, Yaesu GS-232, SPID, EasyComm, Hy-Gain e Hamlib; inseguimento di Luna, Sole e satelliti. Sperimentale.",
      en: "Rotator control from an azimuthal map centred on your locator: double-click and the antenna turns. Prosistel, Yaesu GS-232, SPID, EasyComm, Hy-Gain and Hamlib; Moon, Sun and satellite tracking. Experimental.",
    },
  },
  {
    id: "ip-trx-ctrl",
    name: "IP-TRX-CTRL",
    group: "other",
    repo: "IP-TRX-CTRL",
    bands: "0 → 1296 MHz",
    tagline: {
      it: "Comando a distanza della radio",
      en: "Remote radio control",
    },
    description: {
      it: "Comando della radio via internet: audio bidirezionale cifrato, CAT con Hamlib o TCI, PTT, keyer e decodificatore CW, accesso anche dal browser del telefono.",
      en: "Control your radio over the internet: encrypted two-way audio, CAT via Hamlib or TCI, PTT, CW keyer and decoder, access from a phone browser too.",
    },
  },
].map((p) => ({
  ...p,
  image: `/images/ic8tem/${p.id}.jpg`,
  downloadUrl: `https://github.com/ic8tem/${p.repo}/releases/latest`,
  githubUrl: `https://github.com/ic8tem/${p.repo}`,
  detailsUrl: `${IC8TEM_SITE}programs/${p.id}.html`,
}));
