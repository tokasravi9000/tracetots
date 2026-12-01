import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import type { Art } from "./library";

export type ArtStyle = {
  /** Outline thickness in points. Default scales with size. */
  width?: number;
  /** Dashed tracing outline instead of solid. */
  dashed?: boolean;
  stroke?: string;
  /** Skip small black details (eyes) e.g. for tracing. */
  noDetails?: boolean;
};

/** Where the art's viewBox lands inside a square box (keeps aspect ratio, centred). */
export function artTransform(art: Art, x: number, y: number, size: number) {
  const [vx, vy, vw, vh] = art.viewBox;
  const scale = size / Math.max(vw, vh);
  return { scale, ox: x + (size - vw * scale) / 2 - vx * scale, oy: y + (size - vh * scale) / 2 - vy * scale };
}

/** Draws a library picture in a square box of `size` points at (x, y). */
export function drawArt(doc: SheetDoc, art: Art, x: number, y: number, size: number, style: ArtStyle = {}) {
  if (!art.vector) {
    doc.items.push({ type: "image", svg: art.svg, x, y, w: size, h: size });
    return;
  }
  const { scale, ox, oy } = artTransform(art, x, y, size);
  const width = style.width ?? Math.max(1.1, size * 0.03);
  const stroke = style.stroke ?? (style.dashed ? INK.trace : INK.outline);
  const dash = style.dashed ? [width * 1.8, width * 2.2] : undefined;
  for (const part of art.parts) {
    if (part.kind === "detail") {
      if (!style.noDetails)
        doc.items.push({ type: "path", d: part.d, x: ox, y: oy, scale, fill: style.dashed ? INK.trace : INK.outline });
      continue;
    }
    // White fill first so later parts cover earlier ones, like the original drawing.
    doc.items.push({
      type: "path",
      d: part.d,
      x: ox,
      y: oy,
      scale,
      stroke,
      width,
      dash,
      fill: part.kind === "region" ? "#FFFFFF" : undefined,
    });
  }
}
