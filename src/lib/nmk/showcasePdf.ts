// showcasePdf.ts: the brand showcase PDF pricelist (Turtle AV first). A cover page with the range and a
// clickable contents list, then one coloured banner per product family and one row per SKU with its picture,
// code, description, list price and a link to its product page on nmkelectronics.com.
// Deterministic like pricelistPdf.ts: same data, same PDF. Pass jsPDF in; assets are loaded by the caller
// (showcaseAssetPaths lists them) so this file also runs in Node for previews.
import { money } from "./util";
import type { PdfLogo } from "./pricelistPdf";

type RGB = [number, number, number];

export interface ShowcaseFamily {
  key: string;
  title: string; // "CHAZY 4K"
  kicker: string; // "AV over IP · Dante AV-A"
  tagline: string;
  colors: [RGB, RGB]; // banner gradient, left to right
  hero: string; // image path
}
export interface ShowcaseTheme {
  brandName: string;
  brandUrl: string;
  logoOnDark: string;
  accent: RGB;
  ink: RGB;
  coverStrap: string;
  coverLine: string;
  coverImages: string[];
  family: (code: string) => ShowcaseFamily;
  url: (code: string) => string;
  image: (code: string) => string;
}
export interface ShowcaseItem {
  itemCode: string;
  description: string;
  retail: number;
  heading?: string;
}
export interface ShowcaseInput {
  theme: ShowcaseTheme;
  title: string; // "Q4 2026 Price List"
  currency: string;
  termsLine: string;
  noticeLine: string;
  confidentialLine: string;
  legalName: string;
  entityLogo?: PdfLogo | null;
  items: ShowcaseItem[];
  /** Loaded images by path (see showcaseAssetPaths). Missing ones are left out of the page. */
  images: Record<string, PdfLogo | null | undefined>;
  /** TTF files as base64 by file name (SHOWCASE_FONTS). Without them the PDF falls back to Helvetica. */
  fonts?: Record<string, string> | null;
}

/** Barlow (SIL Open Font License), served from /pdf/fonts/. */
export const SHOWCASE_FONTS = [
  "BarlowCondensed-ExtraBold.ttf",
  "BarlowCondensed-SemiBold.ttf",
  "Barlow-Regular.ttf",
  "Barlow-SemiBold.ttf",
  "Barlow-Bold.ttf",
];
export const SHOWCASE_FONT_DIR = "/pdf/fonts/";

/** Rows (headings dropped) grouped by family, families in order of first appearance. */
export function showcaseGroups(theme: ShowcaseTheme, items: ShowcaseItem[]) {
  const groups = new Map<string, { family: ShowcaseFamily; items: ShowcaseItem[] }>();
  for (const i of items) {
    if (i.heading) continue;
    const f = theme.family(i.itemCode);
    const g = groups.get(f.key) ?? { family: f, items: [] };
    g.items.push(i);
    groups.set(f.key, g);
  }
  return [...groups.values()];
}

/** Every image the PDF can use, for the caller to load. */
export function showcaseAssetPaths(theme: ShowcaseTheme, items: ShowcaseItem[]) {
  const s = new Set<string>([theme.logoOnDark, ...theme.coverImages]);
  for (const g of showcaseGroups(theme, items)) {
    s.add(g.family.hero);
    for (const i of g.items) s.add(theme.image(i.itemCode));
  }
  return [...s];
}

const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
const WHITE: RGB = [255, 255, 255];
const MUTED: RGB = [84, 102, 110];
const LINE: RGB = [226, 236, 236];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildShowcasePdf(jsPDF: any, input: ShowcaseInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true });
  const T = input.theme;
  const W = doc.internal.pageSize.getWidth() as number;
  const H = doc.internal.pageSize.getHeight() as number;
  const M = 30;
  doc.setProperties({
    title: `${T.brandName} ${input.title} ${input.currency}`,
    subject: `${T.brandName} price list`,
    creator: "NMK Unite",
  });

  // ---- fonts: Barlow when loaded, else Helvetica with the same roles
  const F = {
    display: ["helvetica", "bold"],
    label: ["helvetica", "bold"],
    body: ["helvetica", "normal"],
    bodySemi: ["helvetica", "bold"],
    bodyBold: ["helvetica", "bold"],
  } as Record<"display" | "label" | "body" | "bodySemi" | "bodyBold", [string, string]>;
  const fontFiles: [keyof typeof F, string][] = [
    ["display", "BarlowCondensed-ExtraBold.ttf"],
    ["label", "BarlowCondensed-SemiBold.ttf"],
    ["body", "Barlow-Regular.ttf"],
    ["bodySemi", "Barlow-SemiBold.ttf"],
    ["bodyBold", "Barlow-Bold.ttf"],
  ];
  for (const [role, file] of fontFiles) {
    const b64 = input.fonts?.[file];
    if (!b64) continue;
    try {
      const name = file.replace(/\.ttf$/, "");
      doc.addFileToVFS(file, b64);
      doc.addFont(file, name, "normal");
      F[role] = [name, "normal"];
    } catch {
      /* keep Helvetica for this role */
    }
  }
  const font = (role: keyof typeof F, size: number, color: RGB, space = 0) => {
    doc.setFont(F[role][0], F[role][1]);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.setCharSpace(space);
  };
  const fill = (c: RGB) => doc.setFillColor(...c);
  const stroke = (c: RGB) => doc.setDrawColor(...c);
  const opacity = (o: number) => {
    try {
      doc.setGState(new doc.GState({ opacity: o, "stroke-opacity": o }));
    } catch {
      /* older viewers: draw opaque */
    }
  };

  // ---- images
  const fmt = (l: PdfLogo) => (/^data:image\/jpe?g/i.test(l.dataUrl) ? "JPEG" : "PNG");
  const img = (path: string) => input.images[path] ?? null;
  /** Draws an image inside the box. cover = fill and crop (needs a clip), else contain. */
  function image(path: string, x: number, y: number, w: number, h: number, cover = false) {
    const l = img(path);
    if (!l) return false;
    const s = cover ? Math.max(w / l.width, h / l.height) : Math.min(w / l.width, h / l.height);
    const iw = l.width * s,
      ih = l.height * s;
    doc.addImage(l.dataUrl, fmt(l), x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, path, "FAST");
    return true;
  }
  function clipRound(x: number, y: number, w: number, h: number, r: number, draw: () => void) {
    doc.saveGraphicsState();
    doc.roundedRect(x, y, w, h, r, r, null);
    doc.clip();
    doc.discardPath();
    draw();
    doc.restoreGraphicsState();
  }
  function gradient(x: number, y: number, w: number, h: number, a: RGB, b: RGB, steps = 48) {
    const sw = w / steps;
    for (let i = 0; i < steps; i++) {
      fill(mix(a, b, i / (steps - 1)));
      doc.rect(x + i * sw, y, sw + 0.6, h, "F");
    }
  }
  /** A small "open in new" arrow. */
  function arrow(x: number, y: number, s: number, c: RGB) {
    stroke(c);
    doc.setLineWidth(s * 0.16);
    doc.line(x, y + s, x + s, y);
    doc.line(x + s * 0.35, y, x + s, y);
    doc.line(x + s, y, x + s, y + s * 0.65);
  }
  function fitText(text: string, maxW: number) {
    if (doc.getTextWidth(text) <= maxW) return text;
    let t = text;
    while (t.length > 1 && doc.getTextWidth(t + "…") > maxW) t = t.slice(0, -1);
    return t.trimEnd() + "…";
  }

  const groups = showcaseGroups(T, input.items);
  const count = groups.reduce((a, g) => a + g.items.length, 0);
  const quarter = /^(Q\d \d{4})/.exec(input.title)?.[1] ?? input.title;
  const infoLine = [`Prices in ${input.currency}`, input.termsLine, input.noticeLine]
    .filter((s) => s && s.trim())
    .join("   ·   ");

  // ================= content pages =================
  const HEAD = 58; // header band
  const TOP = HEAD + 30;
  const BOTTOM = H - 56;
  const ROW = 54;
  const BANNER = 112;
  const familyPage = new Map<string, number>();

  /** The distributor's (NMK entity) logo on a white rounded chip; links to nmkelectronics.com. */
  function entityChip(x: number, y: number, w: number, h: number, r = 9) {
    fill(WHITE);
    doc.roundedRect(x, y, w, h, r, r, "F");
    const l = input.entityLogo;
    if (!l) return;
    const pw = w - h * 0.4,
      ph = h * 0.72;
    const s = Math.min(pw / l.width, ph / l.height);
    doc.addImage(
      l.dataUrl,
      fmt(l),
      x + (w - l.width * s) / 2,
      y + (h - l.height * s) / 2,
      l.width * s,
      l.height * s,
      "entity",
      "FAST",
    );
    doc.link(x, y, w, h, { url: "https://www.nmkelectronics.com/" });
  }

  function pageChrome() {
    fill(T.ink);
    doc.rect(0, 0, W, HEAD, "F");
    fill(T.accent);
    doc.rect(0, HEAD, W, 2.2, "F");
    image(T.logoOnDark, M, 21, 120, 16);
    doc.link(M, 18, 120, 22, { url: T.brandUrl });
    const cw = 92;
    entityChip(W - M - cw, 11, cw, 36, 8);
    font("label", 10.5, WHITE, 1.2);
    doc.text(`${input.title.toUpperCase()}`, W - M - cw - 14, 27, { align: "right" });
    font("label", 8, T.accent, 1.2);
    doc.text(`${input.currency} · ${T.brandName.toUpperCase()}`, W - M - cw - 14, 39, {
      align: "right",
    });
    font("body", 6.8, MUTED);
    doc.text(fitText(infoLine, W - 2 * M), M, HEAD + 15);
  }
  function newPage() {
    doc.addPage();
    pageChrome();
    return TOP;
  }

  function banner(g: (typeof groups)[number], y: number) {
    const f = g.family;
    const x = M,
      w = W - 2 * M,
      h = BANNER;
    clipRound(x, y, w, h, 12, () => {
      gradient(x, y, w, h, f.colors[0], f.colors[1]);
      // soft rings
      opacity(0.1);
      stroke(WHITE);
      doc.setLineWidth(14);
      doc.circle(x + w - 200, y + h + 30, 120, "S");
      doc.setLineWidth(6);
      doc.circle(x + w * 0.42, y - 40, 70, "S");
      opacity(1);
    });
    // picture tile on the right
    const tw = 150,
      th = h - 20,
      tx = x + w - tw - 10,
      ty = y + 10;
    fill(WHITE);
    doc.roundedRect(tx, ty, tw, th, 9, 9, "F");
    clipRound(tx, ty, tw, th, 9, () => {
      const l = img(f.hero);
      const photo = l && /\/(life|fam)-/.test(f.hero);
      if (photo) image(f.hero, tx, ty, tw, th, true);
      else image(f.hero, tx + 6, ty + 4, tw - 12, th - 8);
    });
    // words
    const lx = x + 20,
      maxW = w - tw - 50;
    font("label", 8, WHITE, 1.4);
    opacity(0.85);
    doc.text(f.kicker.toUpperCase(), lx, y + 24);
    opacity(1);
    let size = 27;
    font("display", size, WHITE, 0.3);
    while (doc.getTextWidth(f.title) > maxW && size > 16) font("display", --size, WHITE, 0.3);
    doc.text(f.title, lx, y + 52);
    font("body", 8.6, WHITE);
    const lines = doc.splitTextToSize(f.tagline, maxW).slice(0, 2) as string[];
    doc.text(lines, lx, y + 68, { lineHeightFactor: 1.3 });
    // pill: "N products · Explore the range"
    const pill = `${g.items.length} ${g.items.length === 1 ? "PRODUCT" : "PRODUCTS"}   ·   EXPLORE ON NMKELECTRONICS.COM`;
    font("label", 7.2, WHITE, 0.8);
    const pw = doc.getTextWidth(pill) + 30;
    stroke(WHITE);
    doc.setLineWidth(0.8);
    doc.roundedRect(lx, y + h - 26, pw, 16, 8, 8, "S");
    doc.text(pill, lx + 10, y + h - 15.4);
    arrow(lx + pw - 15, y + h - 21.6, 5.5, WHITE);
    const link = g.items.map((i) => T.url(i.itemCode)).find((u) => u !== T.brandUrl);
    doc.link(lx, y + h - 26, pw, 16, { url: link && g.items.length === 1 ? link : T.brandUrl });
  }

  function row(i: ShowcaseItem, y: number, n: number) {
    const x = M,
      w = W - 2 * M;
    if (n % 2 === 1) {
      fill([246, 250, 250]);
      doc.roundedRect(x, y + 2, w, ROW - 4, 8, 8, "F");
    }
    const url = T.url(i.itemCode);
    // picture
    const s = ROW - 12,
      px = x + 8,
      py = y + 6;
    fill(WHITE);
    stroke(LINE);
    doc.setLineWidth(0.7);
    doc.roundedRect(px, py, s, s, 7, 7, "FD");
    clipRound(px, py, s, s, 7, () => image(T.image(i.itemCode), px + 2, py + 2, s - 4, s - 4));
    // code + description
    const tx = px + s + 14;
    const priceW = 108;
    const descW = w - (tx - x) - priceW - 10;
    font("label", 11.5, T.ink, 0.4);
    doc.text(i.itemCode, tx, y + 17);
    let bx = tx + doc.getTextWidth(i.itemCode) + 8;
    if (/-PROMO$/i.test(i.itemCode)) {
      font("label", 6.6, WHITE, 0.8);
      const bw = doc.getTextWidth("BUY 5 GET 1") + 10;
      fill([240, 84, 36]);
      doc.roundedRect(bx, y + 8.5, bw, 11, 5.5, 5.5, "F");
      doc.text("BUY 5 GET 1", bx + 5, y + 16.3);
      bx += bw + 6;
    }
    font("body", 8.4, MUTED);
    const desc = doc.splitTextToSize(i.description, descW).slice(0, 2) as string[];
    if (desc.length === 2 && doc.splitTextToSize(i.description, descW).length > 2)
      desc[1] = fitText(desc[1] + " …", descW);
    doc.text(desc, tx, y + 28, { lineHeightFactor: 1.2 });
    // link
    const linkY = desc.length > 1 ? y + 48 : y + 42;
    const lbl =
      url === T.brandUrl
        ? "Turtle AV range on nmkelectronics.com"
        : "View product on nmkelectronics.com";
    font("bodySemi", 7, mix(T.accent, T.ink, 0.35), 0.2);
    doc.text(lbl, tx, linkY);
    const lw = doc.getTextWidth(lbl);
    arrow(tx + lw + 3, linkY - 5.2, 4.6, mix(T.accent, T.ink, 0.35));
    doc.link(tx, linkY - 8, lw + 10, 11, { url });
    doc.link(px, py, s, s, { url });
    // price
    font("label", 6.8, MUTED, 1.2);
    doc.text(`LIST PRICE · ${input.currency}`, x + w - 12, y + 20, { align: "right" });
    font("display", 17, T.ink, 0.2);
    doc.text(money(i.retail), x + w - 12, y + 38, { align: "right" });
  }

  // cover is page 1; content starts on page 2
  doc.setPage(1);
  let y = newPage();
  let n = 0;
  for (const g of groups) {
    // Keep a family on one page when it fits on one; a bigger family starts where at least 3 rows fit.
    // A page that is still less than half full takes the start of the family instead of leaving a gap.
    const whole = BANNER + 10 + g.items.length * ROW;
    const halfEmpty = y - TOP < (BOTTOM - TOP) * 0.55;
    const need = whole <= BOTTOM - TOP && !halfEmpty ? whole : BANNER + 10 + 3 * ROW;
    if (y + need > BOTTOM) y = newPage();
    familyPage.set(g.family.key, doc.getNumberOfPages());
    banner(g, y);
    y += BANNER + 10;
    n = 0;
    // No orphan: when only one row would spill to the next page, move one more with it.
    const fitHere = Math.floor((BOTTOM - y) / ROW);
    const breakAt = g.items.length - fitHere === 1 && fitHere >= 3 ? fitHere - 1 : -1;
    for (const i of g.items) {
      if (y + ROW > BOTTOM || n === breakAt) {
        y = newPage();
        // family reminder on a continued page
        font("label", 8, T.accent, 1.4);
        doc.text(`${g.family.title} · CONTINUED`, M, y + 4);
        y += 12;
      }
      row(i, y, n++);
      y += ROW;
    }
    y += 16;
  }
  // closing panel
  // (left out when it would sit alone on a page)
  const closeH = 80;
  if (y + closeH <= BOTTOM) {
    const x = M,
      w = W - 2 * M;
    clipRound(x, y, w, closeH, 12, () => {
      gradient(x, y, w, closeH, T.ink, mix(T.ink, T.accent, 0.35));
    });
    font("display", 20, WHITE, 0.3);
    doc.text("NEED A QUOTE OR A DEMO?", x + 22, y + 34);
    font("body", 9, [205, 226, 228]);
    doc.text(
      `Talk to your NMK account manager. Specs for every product are online.`,
      x + 22,
      y + 52,
    );
    const cta = "SEE THE RANGE ON NMKELECTRONICS.COM";
    font("label", 8, T.ink, 0.9);
    const cw = doc.getTextWidth(cta) + 32;
    fill(T.accent);
    const bx = x + w - 22 - cw,
      by = y + 28;
    doc.roundedRect(bx, by, cw, 22, 11, 11, "F");
    doc.text(cta, bx + 12, by + 14);
    arrow(bx + cw - 17, by + 8, 5.5, T.ink);
    doc.link(bx, by, cw, 22, { url: T.brandUrl });
  }

  // ================= cover (page 1) =================
  doc.setPage(1);
  fill(T.ink);
  doc.rect(0, 0, W, H, "F");
  // glow
  for (let r = 0; r < 14; r++) {
    opacity(0.035);
    fill(T.accent);
    doc.circle(W - 40, 120, 40 + r * 22, "F");
  }
  opacity(1);
  stroke(T.accent);
  opacity(0.25);
  doc.setLineWidth(1);
  doc.circle(W - 40, 120, 330, "S");
  doc.circle(W - 40, 120, 250, "S");
  opacity(1);

  image(T.logoOnDark, M, 46, 210, 28);
  doc.link(M, 40, 210, 40, { url: T.brandUrl });
  entityChip(W - M - 132, 38, 132, 46, 10);
  font("label", 9, T.accent, 2.2);
  doc.text(T.coverStrap.toUpperCase(), M, 98);

  font("display", 76, WHITE, 0.5);
  doc.text("PRICE LIST", M - 3, 172);
  font("display", 40, T.accent, 0.5);
  doc.text(`${quarter}  ·  ${input.currency}`, M - 1, 214);
  font("body", 10, [196, 216, 220]);
  doc.text(doc.splitTextToSize(T.coverLine, 330), M, 240, { lineHeightFactor: 1.4 });

  // picture mosaic
  const my = 296,
    mh = 250;
  const big = 300;
  const [c0, c1, c2] = T.coverImages;
  const tile = (p: string | undefined, x: number, yy: number, w: number, h: number) => {
    fill([20, 50, 60]);
    doc.roundedRect(x, yy, w, h, 14, 14, "F");
    if (p) clipRound(x, yy, w, h, 14, () => image(p, x, yy, w, h, true));
  };
  tile(c0, M, my, big, mh);
  const sx = M + big + 10,
    sw = W - M - sx;
  tile(c1, sx, my, sw, (mh - 10) / 2);
  tile(c2, sx, my + (mh - 10) / 2 + 10, sw, (mh - 10) / 2);
  // stat chips over the mosaic
  const chip = (label: string, value: string, x: number, yy: number) => {
    font("display", 20, T.ink, 0.2);
    const vw = doc.getTextWidth(value);
    font("label", 7, T.ink, 1);
    const lw = doc.getTextWidth(label);
    const cw = Math.max(vw, lw) + 24;
    fill(T.accent);
    doc.roundedRect(x, yy, cw, 42, 10, 10, "F");
    font("display", 20, T.ink, 0.2);
    doc.text(value, x + 12, yy + 22);
    font("label", 7, T.ink, 1);
    doc.text(label, x + 12, yy + 34);
    return cw;
  };
  const c1w = chip("PRODUCTS", String(count), M + 14, my + mh - 56);
  chip("PRODUCT FAMILIES", String(groups.length), M + 14 + c1w + 8, my + mh - 56);

  // contents
  let cy = my + mh + 34;
  font("label", 9, T.accent, 2.2);
  doc.text("IN THIS PRICE LIST", M, cy);
  cy += 12;
  const colW = (W - 2 * M - 16) / 2;
  const per = Math.ceil(groups.length / 2);
  const rowH = Math.min(26, (H - 96 - cy) / Math.max(1, per));
  groups.forEach((g, k) => {
    const col = k < per ? 0 : 1;
    const rx = M + col * (colW + 16),
      ry = cy + (k % per) * rowH;
    stroke([38, 70, 80]);
    doc.setLineWidth(0.6);
    doc.line(rx, ry + rowH, rx + colW, ry + rowH);
    fill(g.family.colors[0]);
    doc.circle(rx + 4, ry + rowH / 2 + 0.5, 3.2, "F");
    font("label", 10, WHITE, 0.5);
    doc.text(fitText(g.family.title, colW - 70), rx + 14, ry + rowH / 2 + 4);
    const p = familyPage.get(g.family.key) ?? 2;
    font("label", 8, [150, 180, 186], 0.6);
    doc.text(
      `${g.items.length}  ·  P.${String(p).padStart(2, "0")}`,
      rx + colW,
      ry + rowH / 2 + 4,
      {
        align: "right",
      },
    );
    doc.link(rx, ry, colW, rowH, { pageNumber: p });
  });

  // cover foot: distributor
  const fy = H - 74;
  fill(WHITE);
  doc.roundedRect(M, fy, 128, 46, 10, 10, "F");
  if (input.entityLogo) {
    const l = input.entityLogo;
    const s = Math.min(108 / l.width, 34 / l.height);
    doc.addImage(
      l.dataUrl,
      fmt(l),
      M + 10 + (108 - l.width * s) / 2,
      fy + 6 + (34 - l.height * s) / 2,
      l.width * s,
      l.height * s,
      "entity",
      "FAST",
    );
  }
  font("label", 7.5, T.accent, 1.6);
  doc.text("AUTHORISED DISTRIBUTOR", M + 144, fy + 14);
  font("bodySemi", 9.5, WHITE);
  doc.text(input.legalName, M + 144, fy + 28);
  font("body", 7.4, [170, 196, 200]);
  doc.text(fitText(infoLine, W - M - (M + 144)), M + 144, fy + 41);

  // ================= footers =================
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    const dark = p === 1;
    font("body", 6.4, dark ? [120, 150, 156] : MUTED);
    doc.text(fitText(input.confidentialLine, W - 2 * M - 60), M, H - 16);
    if (!dark) {
      stroke(LINE);
      doc.setLineWidth(0.6);
      doc.line(M, H - 40, W - M, H - 40);
      font("bodySemi", 7, T.ink);
      doc.text(input.legalName, M, H - 27);
      font("display", 12, T.accent, 0.4);
      doc.text(String(p).padStart(2, "0"), W - M, H - 24, { align: "right" });
      font("label", 6.8, MUTED, 1);
      doc.text(`OF ${String(pages).padStart(2, "0")}`, W - M, H - 15, { align: "right" });
    }
  }
  doc.setCharSpace(0);
  return doc;
}
