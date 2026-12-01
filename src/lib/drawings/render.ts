import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { COLOUR_HEX } from "@/lib/generators/colouring";
import type { ArtPart } from "@/lib/art/parse";
import type { StepDrawing } from "./parse";

export const GHOST = "#B8C0CC";

/** Where the drawing's viewBox lands in a square box (keeps aspect ratio, centred). */
export function drawingTransform(d: StepDrawing, x: number, y: number, size: number) {
  const [vx, vy, vw, vh] = d.viewBox;
  const scale = size / Math.max(vw, vh);
  return { scale, ox: x + (size - vw * scale) / 2 - vx * scale, oy: y + (size - vh * scale) / 2 - vy * scale };
}

/** Line width in points for a drawing `size` points wide: thick and smooth, never thin. */
export const lineWidth = (size: number, factor = 1) => Math.max(2.2, Math.min(8, size * 0.03)) * factor;

function parts(doc: SheetDoc, ps: ArtPart[], t: ReturnType<typeof drawingTransform>, style: { stroke: string; width: number; dash?: number[]; fill?: (p: ArtPart) => string | undefined }) {
  for (const p of ps) {
    if (p.kind === "detail") {
      doc.items.push({ type: "path", d: p.d, x: t.ox, y: t.oy, scale: t.scale, fill: style.stroke });
      continue;
    }
    doc.items.push({ type: "path", d: p.d, x: t.ox, y: t.oy, scale: t.scale, stroke: style.stroke, width: style.width, dash: style.dash, fill: style.fill?.(p) });
  }
}

export type DrawMode =
  /** Steps 1..upto: earlier steps light grey, step `upto` thick black. */
  | { kind: "step"; upto: number }
  /** Everything in black (finished drawing). */
  | { kind: "finished" }
  /** Everything dotted, to trace. */
  | { kind: "dotted" }
  /** Filled with the colour reference colours. */
  | { kind: "coloured" };

export function drawSteps(doc: SheetDoc, d: StepDrawing, x: number, y: number, size: number, mode: DrawMode) {
  const t = drawingTransform(d, x, y, size);
  const w = lineWidth(size);
  if (mode.kind === "step") {
    d.steps.slice(0, mode.upto - 1).forEach((s) => parts(doc, s, t, { stroke: GHOST, width: w * 0.7 }));
    parts(doc, d.steps[mode.upto - 1]!, t, { stroke: INK.outline, width: w * 1.15 });
    if (mode.upto === d.steps.length) parts(doc, d.details, t, { stroke: INK.outline, width: w });
    return;
  }
  const all = [...d.steps.flat(), ...d.details];
  if (mode.kind === "finished") parts(doc, all, t, { stroke: INK.outline, width: w });
  else if (mode.kind === "dotted") parts(doc, all, t, { stroke: INK.trace, width: w * 0.8, dash: [w * 0.9, w * 1.6] });
  else parts(doc, all, t, { stroke: INK.outline, width: w, fill: (p) => (p.kind === "region" ? (COLOUR_HEX[p.color ?? ""] ?? undefined) : undefined) });
}

/** Does the drawing have any colours for a colour reference? */
export const hasColours = (d: StepDrawing) => d.steps.flat().some((p) => p.kind === "region" && p.color && COLOUR_HEX[p.color]);
