// turtleAvShowcase.ts: the Turtle AV look of the PDF pricelist (product families, images, NMK website links).
// Images live in /public/pdf/turtle-av/ (from nmkelectronics.com and turtleav.com, Nov 2026).
// Links: the 30 SKUs that have a product page on nmkelectronics.com get it; every other SKU gets its base
// product's page (PROMO bundles) or the Turtle AV brand page. Add a code to NMK_PAGES when its page goes live.
import type { ShowcaseFamily, ShowcaseTheme } from "./showcasePdf";
import { productFamily } from "./productGroups";

const IMG = "/pdf/turtle-av/";
export const TURTLE_AV_BRAND_URL = "https://www.nmkelectronics.com/partners/turtle_av";

/** Codes with a live product page: https://www.nmkelectronics.com/turt-<code>.html */
const NMK_PAGES = new Set(
  (
    "TAV-CHAZY-CTL TAV-CHAZY-CTLPRO TAV-CHAZY4K-RX TAV-CHAZY4K-TX TAV-CHAZYUSB-TX TAV-CHAZYWPUS-TX " +
    "TAV-D2BEN TAV-D2LDE TAV-D2LDE-PRO TAV-D2LEN TAV-D2LEN-PRO TAV-D2USB TAV-D2USB-PRO TAV-D2XDE TAV-D2XEN " +
    "TAV-DARWIN-CTL TAV-DARWINHD-RX TAV-DARWINHD-TX TAV-DOWNTOWN TAV-DPA150D TAV-DPA30D TAV-MINEOLA16XLR " +
    "TAV-MINEOLA2XLR TAV-MINEOLA4XLR TAV-MINEOLA8XLR TAV-MX44VW TAV-MX88VW TAV-PHOENIX8 TAV-USBEXTKIT1 TAV-USBEXTKIT2"
  ).split(" "),
);

/** Product images by code. Codes not listed fall back to their family's picture. */
const IMAGES: Record<string, string> = {};
for (const c of NMK_PAGES) IMAGES[c] = `${IMG}${c.toLowerCase()}.jpg`;
Object.assign(IMAGES, {
  "TAV-BBHDMI-RX": `${IMG}tav-bbhdmi-rx.jpg`,
  "TAV-BBHDMI-TX": `${IMG}tav-bbusbc-tx.jpg`,
  "TAV-BBUSBC-RX": `${IMG}tav-bbusbc-rx.jpg`,
  "TAV-BBUSBC-TX": `${IMG}tav-bbusbc-tx.jpg`,
  "TAV-BTWPUS-BLACK": `${IMG}tav-btwpus-black.jpg`,
  "TAV-BTWPEU-BLACK": `${IMG}tav-btwpus-black.jpg`,
  "TAV-BTWPUS-WHITE": `${IMG}tav-btwpus-white.jpg`,
  "TAV-BTWPEU-WHITE": `${IMG}tav-btwpus-white.jpg`,
  "TAV-CHAZY4K-MV": `${IMG}tav-chazy4k-mv.jpg`,
  "TAV-CHAZYRACK1U": `${IMG}fam-chazyrack.jpg`,
  "TAV-CHAZYRACK6U": `${IMG}fam-chazyrack.jpg`,
  "TAV-DARWIN4K-TX": `${IMG}tav-darwin4k-tx.jpg`,
  "TAV-DARWIN4K-RX": `${IMG}tav-darwin4k-rx.jpg`,
  "TAV-DARWIN4K-CTL": `${IMG}tav-darwin4k-ctl.jpg`,
  "TAV-DARWINRACK1U": `${IMG}tav-darwinhd-tx.jpg`,
  "TAV-DARWINRACK4U": `${IMG}tav-darwinhd-tx.jpg`,
  "TAV-DDB": `${IMG}tav-ddb.jpg`,
  "TAV-JEF": `${IMG}tav-jef.jpg`,
  "TAV-MINEOLAMICRO": `${IMG}tav-mineolamicro.jpg`,
});
// XLR wall plates: one picture shows both colours.
for (const io of ["IN", "OUT"])
  for (const r of ["US", "EU"])
    for (const c of ["W", "B"]) IMAGES[`TAV-XLRWP-${io}-${r}-${c}`] = `${IMG}tav-xlrwp-b.jpg`;

type RGB = [number, number, number];
// Gradients in the spirit of turtleav.com's product tiles: aqua, ocean, violet, orange.
const AQUA: [RGB, RGB] = [
  [0, 191, 179],
  [8, 112, 122],
];
const OCEAN: [RGB, RGB] = [
  [11, 74, 122],
  [18, 160, 184],
];
const VIOLET: [RGB, RGB] = [
  [124, 77, 235],
  [74, 36, 168],
];
const ORANGE: [RGB, RGB] = [
  [255, 140, 0],
  [240, 84, 36],
];
const INK: [RGB, RGB] = [
  [16, 44, 56],
  [6, 24, 32],
];

/** Keyed by the family names in productGroups.ts (Turtle AV list). */
const FAMILIES: Record<string, Omit<ShowcaseFamily, "key">> = {
  "Chazy 4K AV over IP (Dante AV-A)": {
    title: "CHAZY 4K",
    kicker: "AV over IP · Dante AV-A",
    tagline:
      "4K encoders, decoders, wall plate and multiviewer on Dante AV-A, with central control and rack kits.",
    colors: OCEAN,
    hero: `${IMG}fam-chazy.jpg`,
  },
  "Darwin HD AV over IP": {
    title: "DARWIN HD",
    kicker: "AV over IP · H.265 1080p60",
    tagline: "HD transmitters and receivers with a central management box and rack enclosures.",
    colors: AQUA,
    hero: `${IMG}tav-darwinhd-tx.jpg`,
  },
  "Darwin 4K AV over IP": {
    title: "DARWIN 4K",
    kicker: "AV over IP · 4K HDMI",
    tagline: "4K HDMI over IP transmitters and receivers with Darwin 4K Control.",
    colors: VIOLET,
    hero: `${IMG}tav-darwin4k-tx.jpg`,
  },
  "Mineola and Phoenix Dante audio bridges": {
    title: "MINEOLA & PHOENIX",
    kicker: "Dante audio bridges",
    tagline:
      "Analog-to-Dante bridges from the pocket-size MICro up to 16x16 XLR, plus the Phoenix 8x8.",
    colors: ORANGE,
    hero: `${IMG}life-micro.jpg`,
  },
  "Boardroom Buddy": {
    title: "BOARDROOM BUDDIES",
    kicker: "HDMI and USB-C extension",
    tagline: "HDMI and USB-C transmitters and receivers that bring laptops to the room display.",
    colors: OCEAN,
    hero: `${IMG}life-boardroom.jpg`,
  },
  "USB extender kits": {
    title: "USB EXTENDER KITS",
    kicker: "USB 3.2 and USB-C 4K60",
    tagline:
      "USB 3.2 Gen 1 and USB-C 4K60 video extender kits, also in buy-5-get-1-free six-packs.",
    colors: AQUA,
    hero: `${IMG}tav-usbextkit2.jpg`,
  },
  "Dante wall plates": {
    title: "DANTE WALL PLATES",
    kicker: "Bluetooth and XLR · US and EU boxes",
    tagline:
      "Bluetooth and dual XLR in/out Dante wall plates for US 1-gang and EU boxes, in black or white.",
    colors: VIOLET,
    hero: `${IMG}life-btwp.jpg`,
  },
  "Dante adapters": {
    title: "DANTE ADAPTERS",
    kicker: "2-channel line, XLR, USB and Bluetooth",
    tagline: "Two-channel Dante adapters with gain controls, in standard and DantePro versions.",
    colors: AQUA,
    hero: `${IMG}tav-d2xen.jpg`,
  },
  "Dante amplifiers": {
    title: "DANTE AMPLIFIERS",
    kicker: "30 W PoE+ and 150 W",
    tagline: "Dante power amplifiers for networked speakers, from PoE+ powered to 150 watts.",
    colors: ORANGE,
    hero: `${IMG}tav-dpa150d.jpg`,
  },
  "Video wall matrix": {
    title: "VIDEO WALL MATRIX",
    kicker: "4K60 matrix and multiviewer",
    tagline: "4x4 and 8x8 4K60 switchers that also run video walls and multiview layouts.",
    colors: INK,
    hero: `${IMG}tav-mx88vw.jpg`,
  },
  "Dante bridges, preamps and decoders": {
    title: "BRIDGES, PREAMPS & DECODERS",
    kicker: "Dante infrastructure",
    tagline:
      "Dante Domain Bridge, the JEF mic preamp and DOWNTOWN, a Dolby Atmos and DTS:X to Dante encoder.",
    colors: VIOLET,
    hero: `${IMG}tav-downtown.jpg`,
  },
};
const OTHER: Omit<ShowcaseFamily, "key"> = {
  title: "MORE FROM TURTLE AV",
  kicker: "Turtle AV",
  tagline: "More Turtle AV products, available through NMK Electronics.",
  colors: INK,
  hero: `${IMG}fam-boardroom.jpg`,
};

const baseCode = (code: string) => code.toUpperCase().replace(/-PROMO$/, "");

/** nmkelectronics.com page of one SKU. */
export function turtleAvUrl(code: string) {
  const c = baseCode(code);
  return NMK_PAGES.has(c)
    ? `https://www.nmkelectronics.com/turt-${c.toLowerCase()}.html`
    : TURTLE_AV_BRAND_URL;
}

export function turtleAvFamily(code: string): ShowcaseFamily {
  const key = productFamily("Turtle AV", code) ?? "Other";
  return { key, ...(FAMILIES[key] ?? OTHER) };
}

export function turtleAvImage(code: string) {
  const c = baseCode(code);
  return IMAGES[c] ?? turtleAvFamily(c).hero;
}

export const TURTLE_AV_THEME: ShowcaseTheme = {
  brandName: "Turtle AV",
  brandUrl: TURTLE_AV_BRAND_URL,
  logoOnDark: `${IMG}logo-aqua.png`,
  accent: [0, 191, 179],
  ink: [7, 26, 34],
  coverStrap: "AV over IP, Dante audio and extension",
  coverLine:
    "The Turtle AV range from NMK Electronics: Chazy and Darwin AV over IP, Dante adapters, bridges, wall plates and amplifiers, and Boardroom Buddy extenders.",
  coverImages: [`${IMG}fam-chazy.jpg`, `${IMG}life-btwp.jpg`, `${IMG}tav-xlrwp-w.jpg`],
  family: turtleAvFamily,
  url: turtleAvUrl,
  image: turtleAvImage,
};

/** Brands with a showcase look, by upper-case brand name. Others keep the plain table template. */
export const SHOWCASE_THEMES: Record<string, ShowcaseTheme> = { "TURTLE AV": TURTLE_AV_THEME };
export const showcaseThemeFor = (brand: string) =>
  SHOWCASE_THEMES[brand.trim().toUpperCase()] ?? null;
