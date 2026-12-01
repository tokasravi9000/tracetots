import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import type { PathItem, SheetDoc, SheetItem, TextItem } from "./doc";
import { hasDevanagari, shape } from "./devanagari";

/**
 * Converts TextItems into filled PathItems (Andika for Latin text, HarfBuzz-shaped
 * Noto Sans Devanagari for Hindi), so PDFs and SVG previews look identical without
 * embedding fonts. Server-only (reads files). Hindi needs `await ensureShaper()` first.
 */

type Font = {
  unitsPerEm: number;
  layout: (text: string) => {
    glyphs: { path: FontPath }[];
    positions: { xAdvance: number; xOffset: number; yOffset: number }[];
  };
};
type FontPath = {
  scale: (sx: number, sy: number) => FontPath;
  translate: (x: number, y: number) => FontPath;
  toSVG: () => string;
};

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
let fonts: { regular: Font; bold: Font } | null = null;

function loadFonts() {
  if (!fonts) {
    const create = (fontkit as unknown as { create: (b: Buffer) => Font }).create;
    fonts = {
      regular: create(readFileSync(path.join(FONT_DIR, "Andika-Regular.ttf"))),
      bold: create(readFileSync(path.join(FONT_DIR, "Andika-Bold.ttf"))),
    };
  }
  return fonts;
}

function textToPath(item: TextItem): PathItem {
  // Hindi (and other Devanagari) text needs real shaping: HarfBuzz + Noto Sans Devanagari.
  if (hasDevanagari(item.text)) {
    const shaped = shape(item.text, { x: item.x, y: item.y, size: item.size, font: item.weight === "bold" ? "text-bold" : "text", align: item.align });
    return { type: "path", d: shaped.d, x: 0, y: 0, scale: 1, fill: item.color ?? "#1D2939" };
  }
  const font = loadFonts()[item.weight === "bold" ? "bold" : "regular"];
  const s = item.size / font.unitsPerEm;
  const run = font.layout(item.text);
  const width = run.positions.reduce((sum, p) => sum + p.xAdvance, 0) * s;
  const startX = item.align === "center" ? item.x - width / 2 : item.align === "right" ? item.x - width : item.x;

  let pen = 0;
  const parts: string[] = [];
  run.glyphs.forEach((glyph, i) => {
    const pos = run.positions[i]!;
    const d = glyph.path
      .scale(s, -s)
      .translate(startX + (pen + pos.xOffset) * s, item.y - pos.yOffset * s)
      .toSVG();
    if (d) parts.push(d);
    pen += pos.xAdvance;
  });
  return { type: "path", d: parts.join(" "), x: 0, y: 0, scale: 1, fill: item.color ?? "#1D2939" };
}

/** Returns a copy of the doc where every text item is a path. */
export function outlineText(doc: SheetDoc): SheetDoc {
  const items: SheetItem[] = doc.items.map((item) => (item.type === "text" ? textToPath(item) : item));
  return { ...doc, items };
}
