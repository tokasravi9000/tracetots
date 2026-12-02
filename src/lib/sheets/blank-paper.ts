/**
 * Blank handwriting paper: ruled practice lines with no letters to trace.
 * Client-safe (the maker draws its live preview with it, the API route renders the PDF).
 * All sizes in points; 1 mm = 2.835 pt.
 */
import { createDoc, INK, type PaperSize, type SheetDoc } from "./doc";
import { MARGIN } from "./blocks";

export const BLANK_SIZES = {
  // Distance from the top line to the baseline (the height of a capital letter).
  xl: { cap: 42, label: "Extra large", hint: "15 mm · age 3–4" },
  large: { cap: 32, label: "Large", hint: "11 mm · age 4–5" },
  medium: { cap: 24, label: "Medium", hint: "8.5 mm · age 5–6" },
  small: { cap: 17, label: "Small", hint: "6 mm · age 6+" },
} as const;

export type BlankSize = keyof typeof BLANK_SIZES;
/** dashed = top, dashed middle, baseline. four = also a dashed line for tails (g, y, p). plain = top and baseline. */
export type BlankRuling = "dashed" | "four" | "plain";
export type BlankTop = "name" | "picture" | "none";
export type BlankColour = "blue" | "grey";

export type BlankPaperOptions = {
  size: BlankSize;
  ruling: BlankRuling;
  top: BlankTop;
  colour: BlankColour;
  margin: boolean;
};

export const BLANK_DEFAULTS: BlankPaperOptions = { size: "large", ruling: "dashed", top: "name", colour: "blue", margin: true };

const LINE = { blue: INK.ruling, grey: "#8E97A4" } as const;
const BOTTOM = 48; // room at the foot of the page (School footer sits here)

/** Vertical layout shared by the sheet and the "N lines" note in the maker. */
function layout(doc: SheetDoc, o: BlankPaperOptions) {
  const cap = BLANK_SIZES[o.size].cap;
  const desc = o.ruling === "four" ? cap * 0.5 : 0;
  const gap = Math.max(14, cap * (o.ruling === "four" ? 0.55 : 0.8));
  const pitch = cap + desc + gap;
  let start = o.top === "none" ? 50 : 96;
  if (o.top === "picture") start = Math.round(doc.height * 0.44);
  const rows = Math.max(1, Math.floor((doc.height - BOTTOM - start + gap) / pitch));
  return { cap, desc, pitch, start, rows };
}

export function blankPaperRows(paper: PaperSize, o: BlankPaperOptions) {
  return layout(createDoc(paper, ""), o).rows;
}

export function blankPaperSheet(paper: PaperSize, o: BlankPaperOptions): SheetDoc {
  const doc = createDoc(paper, "Blank handwriting paper");
  const ink = LINE[o.colour];
  const right = doc.width - MARGIN;
  const { cap, desc, pitch, start, rows } = layout(doc, o);

  if (o.top !== "none") {
    doc.items.push(
      { type: "text", text: "Name:", x: MARGIN, y: 62, size: 11, color: INK.muted },
      { type: "line", x1: MARGIN + 36, y1: 64, x2: MARGIN + 270, y2: 64, stroke: INK.muted, width: 0.75 },
      { type: "text", text: "Date:", x: right - 160, y: 62, size: 11, color: INK.muted },
      { type: "line", x1: right - 128, y1: 64, x2: right, y2: 64, stroke: INK.muted, width: 0.75 },
    );
  }
  if (o.top === "picture") {
    doc.items.push({ type: "rect", x: MARGIN, y: 84, w: right - MARGIN, h: start - 84 - 22, radius: 8, stroke: ink, width: 1.25 });
  }

  const lineTop = o.top === "picture" ? start - 10 : start - 14;
  if (o.margin) {
    doc.items.push({ type: "line", x1: MARGIN - 12, y1: lineTop, x2: MARGIN - 12, y2: doc.height - 40, stroke: INK.margin, width: 1 });
  }

  for (let r = 0; r < rows; r++) {
    const y = start + r * pitch;
    const base = y + cap;
    doc.items.push({ type: "line", x1: MARGIN, y1: y, x2: right, y2: y, stroke: ink, width: 1 });
    if (o.ruling !== "plain") {
      doc.items.push({ type: "line", x1: MARGIN, y1: y + cap / 2, x2: right, y2: y + cap / 2, stroke: ink, width: 0.9, dash: [5, 4] });
    }
    doc.items.push({ type: "line", x1: MARGIN, y1: base, x2: right, y2: base, stroke: ink, width: 1.4 });
    if (desc) {
      doc.items.push({ type: "line", x1: MARGIN, y1: base + desc, x2: right, y2: base + desc, stroke: ink, width: 0.75, dash: [2, 4] });
    }
  }
  return doc;
}
