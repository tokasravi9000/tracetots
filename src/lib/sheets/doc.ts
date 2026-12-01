/**
 * A worksheet as a list of drawing items in points (1/72 inch), origin top-left.
 * Templates build a SheetDoc; writers turn it into PDF (render-pdf.ts) or SVG (render-svg.ts).
 * Client-safe: no Node APIs here.
 */

export type PaperSize = "A4" | "LETTER";

export const PAGE: Record<PaperSize, { width: number; height: number }> = {
  A4: { width: 595.28, height: 841.89 },
  LETTER: { width: 612, height: 792 },
};

export type Stroke = {
  stroke?: string;
  /** Line width in points (after scaling). */
  width?: number;
  /** Dash pattern in points, e.g. [4, 4]. */
  dash?: number[];
  fill?: string;
};

export type PathItem = Stroke & {
  type: "path";
  d: string;
  /** Position of the path's origin on the page. */
  x: number;
  y: number;
  scale: number;
};

export type LineItem = Stroke & { type: "line"; x1: number; y1: number; x2: number; y2: number };
export type RectItem = Stroke & { type: "rect"; x: number; y: number; w: number; h: number; radius?: number };
export type CircleItem = Stroke & { type: "circle"; cx: number; cy: number; r: number };
export type TextItem = {
  type: "text";
  text: string;
  x: number;
  /** Baseline position. */
  y: number;
  size: number;
  weight?: "regular" | "bold";
  color?: string;
  align?: "left" | "center" | "right";
};

/** An embedded SVG picture (used for library art that can't be turned into paths). */
export type ImageItem = { type: "image"; svg: string; x: number; y: number; w: number; h: number };

export type SheetItem = PathItem | LineItem | RectItem | CircleItem | TextItem | ImageItem;

export type SheetDoc = {
  paper: PaperSize;
  width: number;
  height: number;
  title: string;
  items: SheetItem[];
};

/** Sheet colours: print-friendly and readable in black-and-white. */
export const INK = {
  text: "#1D2939",
  muted: "#5B6675",
  trace: "#7A8494", // dashed tracing strokes: light enough to trace over
  ruling: "#9DBBEA",
  margin: "#E8807A",
  outline: "#1D2939",
} as const;

export function createDoc(paper: PaperSize, title: string): SheetDoc {
  return { paper, title, ...PAGE[paper], items: [] };
}
