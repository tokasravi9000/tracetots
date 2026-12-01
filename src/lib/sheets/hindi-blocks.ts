import "server-only";
import { strokesFor } from "@/lib/hindi/data";
import { START_GREEN } from "./blocks";
import { guides, MM, shape, sizeForBodyHeight, type DevaFont } from "./devanagari";
import { INK, type SheetDoc } from "./doc";

/**
 * Drawing blocks for Hindi sheets. All Devanagari is shaped with HarfBuzz (devanagari.ts),
 * so matras, half letters and conjuncts are always correct.
 */

/** Pale fill inside tracing letters: shows the real letter shape without giving it away. */
export const TRACE_FILL = "#EEF2F7";
/** Headline (shirorekha) guide colour: stronger than the other guide lines. */
export const HEADLINE = "#4A6FD0";

/** Letter body (headline to baseline) per age. Nursery is at least 40 mm (quality rule). */
export const BODY = { "3-4": 40 * MM, "4-5": 24 * MM, "5-6": 17 * MM } as const;
export type Age = keyof typeof BODY;
export const sizeFor = (age: Age) => sizeForBodyHeight(BODY[age]);

/** Height of one 4-line row (top guide to bottom guide) for a font size. */
export function rowHeight(size: number) {
  const g = guides(size);
  return g.bottom - g.top;
}

/**
 * The 4-line Hindi writing guide: upper-matra line (dashed), shirorekha line (strong),
 * baseline (solid) and lower-matra line (dashed). `top` is the top guide. Returns the baseline y.
 */
export function hindiLines(doc: SheetDoc, x: number, top: number, width: number, size: number) {
  const g = guides(size);
  const base = top - g.top;
  doc.items.push(
    { type: "line", x1: x, y1: base + g.top, x2: x + width, y2: base + g.top, stroke: INK.ruling, width: 0.8, dash: [4, 4] },
    { type: "line", x1: x, y1: base + g.head, x2: x + width, y2: base + g.head, stroke: HEADLINE, width: 1.6 },
    { type: "line", x1: x, y1: base, x2: x + width, y2: base, stroke: INK.ruling, width: 1.25 },
    { type: "line", x1: x, y1: base + g.bottom, x2: x + width, y2: base + g.bottom, stroke: INK.ruling, width: 0.8, dash: [4, 4] },
  );
  return base;
}

export type GlyphMode = "model" | "trace";

/**
 * Draws Devanagari text on a baseline. "model" = solid; "trace" = dashed outline of the
 * real glyph shape on a pale fill, plus the start dot / arrows when stroke data exists
 * (never guessed). Returns the advance width.
 */
export function deva(doc: SheetDoc, text: string, x: number, base: number, size: number, mode: GlyphMode = "model", font: DevaFont = "trace") {
  const s = shape(text, { x, y: base, size, font: fontFor(text, font) });
  if (mode === "model") {
    doc.items.push({ type: "path", d: s.d, x: 0, y: 0, scale: 1, fill: INK.text });
  } else {
    const w = Math.max(0.9, size / 110);
    doc.items.push({ type: "path", d: s.d, x: 0, y: 0, scale: 1, fill: TRACE_FILL, stroke: INK.trace, width: w, dash: [w * 2.2, w * 2] });
    strokeHints(doc, text, s.box, size);
  }
  return s.width;
}

/** Hind draws Devanagari digits (०–९) like Latin ones, so numerals always use Noto Sans Devanagari. */
const DIGITS = /[\u0966-\u096F]/;
const fontFor = (text: string, font: DevaFont): DevaFont => (DIGITS.test(text) ? (font.endsWith("bold") ? "text-bold" : "text") : font);

/** Start dot and arrows from /data/hindi/strokes.json (fractions of the ink box). Nothing when unknown. */
function strokeHints(doc: SheetDoc, text: string, box: { minX: number; minY: number; maxX: number; maxY: number }, size: number) {
  const data = strokesFor(text);
  if (!data?.start) return;
  const at = (p: [number, number]) => [box.minX + p[0] * (box.maxX - box.minX), box.minY + p[1] * (box.maxY - box.minY)] as const;
  const r = Math.max(2.2, size / 40);
  for (const stroke of data.strokes ?? []) {
    if (stroke.length < 2) continue;
    const pts = stroke.map(at);
    doc.items.push({ type: "path", d: `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}`, x: 0, y: 0, scale: 1, stroke: START_GREEN, width: Math.max(0.8, size / 140) });
    const [a, b] = [pts[pts.length - 2]!, pts[pts.length - 1]!];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const h = r * 1.8;
    doc.items.push({
      type: "path",
      d: `M${b[0]} ${b[1]} L${b[0] - h * Math.cos(ang - 0.45)} ${b[1] - h * Math.sin(ang - 0.45)} L${b[0] - h * Math.cos(ang + 0.45)} ${b[1] - h * Math.sin(ang + 0.45)} Z`,
      x: 0,
      y: 0,
      scale: 1,
      fill: START_GREEN,
    });
  }
  const [sx, sy] = at(data.start);
  doc.items.push({ type: "circle", cx: sx, cy: sy, r, fill: START_GREEN });
}

/**
 * One practice row: 4-line guide plus the text repeated across the width.
 * `model` makes the first copy solid; `copies` limits how many (default: as many as fit);
 * `blank` leaves the row empty for writing. Returns the row height.
 */
export function practiceRowHi(
  doc: SheetDoc,
  text: string,
  x: number,
  top: number,
  width: number,
  size: number,
  opts: { model?: boolean; copies?: number; blank?: boolean } = {},
) {
  const base = hindiLines(doc, x, top, width, size);
  if (!opts.blank) {
    const w = shape(text, { size, font: fontFor(text, "trace") }).width;
    const gap = Math.max(size * 0.28, 10);
    const fit = Math.max(1, Math.floor((width - 8 + gap) / (w + gap)));
    const n = Math.min(fit, opts.copies ?? fit);
    for (let i = 0; i < n; i++) deva(doc, text, x + 6 + i * (w + gap), base, size, i === 0 && opts.model ? "model" : "trace");
  }
  return rowHeight(size);
}

/** Hindi or mixed text label (shaped automatically by outlineText). */
export function label(doc: SheetDoc, value: string, x: number, y: number, size: number, opts: { bold?: boolean; color?: string; align?: "left" | "center" | "right" } = {}) {
  doc.items.push({ type: "text", text: value, x, y, size, weight: opts.bold ? "bold" : "regular", color: opts.color ?? INK.text, align: opts.align });
}

export const devaWidth = (text: string, size: number, font: DevaFont = "trace") => shape(text, { size, font: fontFor(text, font) }).width;
