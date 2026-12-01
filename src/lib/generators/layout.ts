import "server-only";
import type { SheetDoc } from "@/lib/sheets/doc";
import { INK } from "@/lib/sheets/doc";
import { drawArt } from "@/lib/art/draw";
import type { Art } from "@/lib/art/library";
import { START_GREEN } from "@/lib/sheets/blocks";

/** `count` copies of a picture in a tidy grid, vertically centred on `centerY`. Returns the group width. */
export function artGroup(
  doc: SheetDoc,
  art: Art,
  count: number,
  x: number,
  centerY: number,
  size: number,
  perLine = 5,
) {
  const lines = Math.ceil(count / perLine);
  const top = centerY - (lines * (size + 6) - 6) / 2;
  for (let i = 0; i < count; i++)
    drawArt(doc, art, x + (i % perLine) * (size + 6), top + Math.floor(i / perLine) * (size + 6), size);
  return Math.min(count, perLine) * (size + 6) - 6;
}

export function answerBox(doc: SheetDoc, x: number, y: number, size: number) {
  doc.items.push({ type: "rect", x, y, w: size, h: size, radius: 8, stroke: INK.muted, width: 1.25 });
}

export function dot(doc: SheetDoc, x: number, y: number, r = 4, color: string = INK.text) {
  doc.items.push({ type: "circle", cx: x, cy: y, r, fill: color });
}

export function startDot(doc: SheetDoc, x: number, y: number, r = 4) {
  dot(doc, x, y, r, START_GREEN);
}

export function text(
  doc: SheetDoc,
  value: string,
  x: number,
  y: number,
  size: number,
  opts: { bold?: boolean; color?: string; align?: "left" | "center" | "right" } = {},
) {
  doc.items.push({
    type: "text",
    text: value,
    x,
    y,
    size,
    weight: opts.bold ? "bold" : "regular",
    color: opts.color ?? INK.text,
    align: opts.align,
  });
}

/** A light rounded panel behind a row or a cell. */
export function panel(doc: SheetDoc, x: number, y: number, w: number, h: number) {
  doc.items.push({ type: "rect", x, y, w, h, radius: 12, stroke: INK.ruling, width: 1 });
}

/** Ten-frames (2 × 5 boxes) with `n` dots, for numbers above 10. */
export function tenFrames(doc: SheetDoc, n: number, x: number, y: number, cell: number) {
  for (let f = 0; f < Math.ceil(n / 10); f++) {
    const fy = y + f * (cell * 2 + 12);
    for (let i = 0; i < 10; i++) {
      const cx = x + (i % 5) * cell;
      const cy = fy + Math.floor(i / 5) * cell;
      doc.items.push({ type: "rect", x: cx, y: cy, w: cell, h: cell, stroke: INK.muted, width: 1.2 });
      if (f * 10 + i < n) dot(doc, cx + cell / 2, cy + cell / 2, cell * 0.3);
    }
  }
}
