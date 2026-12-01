/**
 * Reusable drawing blocks for worksheet templates. Client-safe.
 * All sizes are in points. `y` for handwriting rows is the TOP line.
 */
import { GLYPHS, GRID, LETTER_GAP, layoutText } from "./glyphs";
import { strokeStarts } from "./geometry";
import { INK, type SheetDoc } from "./doc";
import { SHAPES, type ShapeName } from "./shapes";

export const MARGIN = 40;
export const contentWidth = (doc: SheetDoc) => doc.width - MARGIN * 2;

/**
 * Sheet header: title, one-line instruction, then the Name / Date line. No branding:
 * downloaded sheets carry no logo, footer or watermark (only website previews are watermarked).
 * Returns the y where content can start (142, the same for every template).
 */
export function header(doc: SheetDoc, title: string, instruction: string) {
  const right = doc.width - MARGIN;
  doc.items.push(
    { type: "text", text: title, x: MARGIN, y: 72, size: 22, weight: "bold", color: INK.text },
    { type: "text", text: instruction, x: MARGIN, y: 92, size: 12.5, color: INK.muted },
    { type: "text", text: "Name:", x: MARGIN, y: 122, size: 11, color: INK.muted },
    { type: "line", x1: MARGIN + 36, y1: 124, x2: MARGIN + 270, y2: 124, stroke: INK.muted, width: 0.75 },
    { type: "text", text: "Date:", x: right - 160, y: 122, size: 11, color: INK.muted },
    { type: "line", x1: right - 128, y1: 124, x2: right, y2: 124, stroke: INK.muted, width: 0.75 },
  );
  return 142;
}

/** Red margin line down the left side, like an exercise book. */
export function marginLine(doc: SheetDoc, top = 136) {
  doc.items.push({
    type: "line",
    x1: MARGIN - 12,
    y1: top,
    x2: MARGIN - 12,
    y2: doc.height - 40,
    stroke: INK.margin,
    width: 1,
  });
}

/** Three-line handwriting ruling: solid top, dashed midline, solid baseline. */
export function handwritingLines(doc: SheetDoc, x: number, y: number, width: number, capHeight: number) {
  const mid = y + capHeight * (GRID.mid / GRID.base);
  const base = y + capHeight;
  doc.items.push(
    { type: "line", x1: x, y1: y, x2: x + width, y2: y, stroke: INK.ruling, width: 1 },
    { type: "line", x1: x, y1: mid, x2: x + width, y2: mid, stroke: INK.ruling, width: 1, dash: [5, 4] },
    { type: "line", x1: x, y1: base, x2: x + width, y2: base, stroke: INK.ruling, width: 1.25 },
  );
}

export type TraceMode = "model" | "trace";

/**
 * Draws text with the stroke alphabet. `y` is the top line, `capHeight` the
 * distance from top line to baseline. "model" = solid example, "trace" = dashed
 * with a small start dot showing where to begin.
 */
export const START_GREEN = "#2E9E5B";

/** Green start dot plus a small arrowhead pointing the way the stroke goes. */
function startMarker(doc: SheetDoc, at: [number, number], dir: [number, number], r: number, arrow: boolean) {
  doc.items.push({ type: "circle", cx: at[0], cy: at[1], r, fill: START_GREEN });
  if (!arrow) return;
  const [dx, dy] = dir;
  const tip: [number, number] = [at[0] + dx * r * 4.2, at[1] + dy * r * 4.2];
  const base: [number, number] = [at[0] + dx * r * 2.2, at[1] + dy * r * 2.2];
  const w = r * 1.25;
  const p1: [number, number] = [base[0] - dy * w, base[1] + dx * w];
  const p2: [number, number] = [base[0] + dy * w, base[1] - dx * w];
  doc.items.push({
    type: "path",
    d: `M${tip[0].toFixed(2)} ${tip[1].toFixed(2)} L${p1[0].toFixed(2)} ${p1[1].toFixed(2)} L${p2[0].toFixed(2)} ${p2[1].toFixed(2)} Z`,
    x: 0,
    y: 0,
    scale: 1,
    fill: START_GREEN,
  });
}

export function strokeText(
  doc: SheetDoc,
  text: string,
  x: number,
  y: number,
  capHeight: number,
  mode: TraceMode,
  options: { arrows?: boolean } = {},
) {
  const scale = capHeight / GRID.base;
  const { glyphs, width } = layoutText(text);
  const lineWidth = Math.max(1.4, capHeight * 0.045);

  for (const { glyph, x: gx } of glyphs) {
    const ox = x + gx * scale;
    doc.items.push({
      type: "path",
      d: glyph.d,
      x: ox,
      y,
      scale,
      stroke: mode === "model" ? INK.text : INK.trace,
      width: mode === "model" ? lineWidth * 1.3 : lineWidth,
      dash: mode === "trace" ? [lineWidth * 1.6, lineWidth * 2.2] : undefined,
    });
    for (const [dx, dy] of glyph.dots ?? []) {
      doc.items.push({
        type: "circle",
        cx: ox + dx * scale,
        cy: y + dy * scale,
        r: lineWidth * 1.4,
        fill: mode === "model" ? INK.text : INK.trace,
      });
    }
    if (mode === "trace") {
      // Arrows: a dot and direction arrow at the start of every stroke. Otherwise one dot for the first stroke.
      const starts = strokeStarts(glyph.d);
      const markers = options.arrows ? starts : starts.slice(0, 1);
      for (const { start, dir } of markers) {
        startMarker(doc, [ox + start[0] * scale, y + start[1] * scale], dir, lineWidth * 1.5, Boolean(options.arrows));
      }
    }
  }
  return width * scale;
}

/** Width of text in the stroke alphabet at a given cap height. */
export function strokeTextWidth(text: string, capHeight: number) {
  return layoutText(text).width * (capHeight / GRID.base);
}

/**
 * A full practice row: ruling + one solid model + dashed copies to fill the width.
 * Set `copies: 0` to leave the rest blank for free writing.
 */
export function practiceRow(
  doc: SheetDoc,
  text: string,
  y: number,
  capHeight: number,
  options: { copies?: number; model?: boolean; arrows?: boolean } = {},
) {
  const x = MARGIN;
  const width = contentWidth(doc);
  handwritingLines(doc, x, y, width, capHeight);

  const gap = LETTER_GAP * 2.2 * (capHeight / GRID.base);
  const itemWidth = strokeTextWidth(text, capHeight);
  const fit = Math.max(1, Math.floor((width - 12 + gap) / (itemWidth + gap)));
  const copies = Math.min(options.copies ?? fit, fit);

  let cx = x + 8;
  let arrowed = false;
  for (let i = 0; i < copies; i++) {
    const mode: TraceMode = i === 0 && options.model !== false ? "model" : "trace";
    // Arrows on the first dashed copy only, so the row stays calm.
    const arrows = mode === "trace" && !arrowed && options.arrows !== false;
    if (arrows) arrowed = true;
    strokeText(doc, text, cx, y, capHeight, mode, { arrows });
    cx += itemWidth + gap;
  }
}

/** Draws a picture from the shape library in a square box of `size` points. */
export function shape(
  doc: SheetDoc,
  name: ShapeName,
  x: number,
  y: number,
  size: number,
  options: { stroke?: string; width?: number; dash?: number[] } = {},
) {
  const s = SHAPES[name] as { d: string; fill?: string };
  const scale = size / 100;
  doc.items.push({
    type: "path",
    d: s.d,
    x,
    y,
    scale,
    stroke: options.stroke ?? INK.outline,
    width: options.width ?? Math.max(1.2, size * 0.025),
    dash: options.dash,
  });
  if (s.fill) doc.items.push({ type: "path", d: s.fill, x, y, scale, fill: options.stroke ?? INK.outline });
}

/** Rounded box for writing an answer. */
export function answerBox(doc: SheetDoc, x: number, y: number, size: number) {
  doc.items.push({ type: "rect", x, y, w: size, h: size, radius: 10, stroke: INK.muted, width: 1.25 });
}

/** Plain helper so templates can check glyph support. */
export const supportsChar = (char: string) => char === " " || char in GLYPHS;
