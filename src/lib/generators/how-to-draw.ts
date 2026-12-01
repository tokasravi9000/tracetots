import "server-only";
import { INK, type PaperSize, type SheetDoc } from "@/lib/sheets/doc";
import { header } from "@/lib/sheets/blocks";
import { createDoc } from "@/lib/sheets/doc";
import { GLYPHS } from "@/lib/sheets/glyphs";
import { drawings, drawingBySlug, loadDrawings, withArticle, type DrawingData } from "@/lib/drawings/data";
import { drawSteps, hasColours, lineWidth } from "@/lib/drawings/render";
import { text } from "./layout";
import type { AgeGroup, Generator } from "./types";

/**
 * How to Draw: six page formats per drawing (steps, steps + practice, trace and draw,
 * grid drawing, finish the other half, colour it). A4 and US Letter, 12 mm margins.
 */
export const MM = 72 / 25.4;
const SAFE = 12 * MM;
/** The small TraceTots mark on How to Draw sheets (requested in the brief). Set false to remove. */
export const HOW_TO_DRAW_LOGO = true;

export const FORMATS = {
  steps: { name: "Steps", ages: ["3-4", "4-5", "5-6"] },
  "steps-practice": { name: "Steps + practice", ages: ["4-5", "5-6"] },
  "trace-draw": { name: "Trace and draw", ages: ["3-4", "4-5", "5-6"] },
  grid: { name: "Grid drawing", ages: ["5-6"] },
  symmetry: { name: "Finish the other half", ages: ["5-6"] },
  colour: { name: "Colour it", ages: ["3-4", "4-5", "5-6"] },
} as const satisfies Record<string, { name: string; ages: AgeGroup[] }>;
export type DrawFormat = keyof typeof FORMATS;
export const FORMAT_KEYS = Object.keys(FORMATS) as DrawFormat[];

/** Difficulty → age groups (EASY 3–4 & 4–5, MEDIUM 4–5 & 5–6, HARD 5–6). */
const AGES_FOR: Record<string, AgeGroup[]> = { EASY: ["3-4", "4-5"], MEDIUM: ["4-5", "5-6"], HARD: ["5-6"] };

/** Age groups a drawing gets this format for (empty = not made). */
export function formatAges(d: Pick<DrawingData, "difficulty" | "symmetric">, f: DrawFormat): AgeGroup[] {
  if (f === "symmetry" && !d.symmetric) return [];
  return AGES_FOR[d.difficulty]!.filter((a) => (FORMATS[f].ages as readonly string[]).includes(a));
}

const titleFor = (d: DrawingData, us: boolean) => (us ? d.title.us : d.title.gb);
export function formatTitle(d: DrawingData, f: DrawFormat, us = false) {
  const t = titleFor(d, us);
  const a = withArticle(t);
  switch (f) {
    case "steps":
      return `How to Draw ${a}`;
    case "steps-practice":
      return `How to Draw ${a}: Steps and Practice`;
    case "trace-draw":
      return `Trace and Draw ${a}`;
    case "grid":
      return `Grid Drawing: ${t}`;
    case "symmetry":
      return `Finish the Other Half: ${t}`;
    case "colour":
      return `${us ? "Color" : "Colour"} the ${t}`;
  }
}
const INSTRUCTION: Record<DrawFormat, string> = {
  steps: "Follow the steps. The black lines show what to add next.",
  "steps-practice": "Look at the steps, then draw it yourself in the big box.",
  "trace-draw": "Trace the dotted lines, then draw it on your own.",
  grid: "Copy the drawing square by square into the empty grid.",
  symmetry: "Draw the other half so both sides match.",
  colour: "Colour the picture. Use the little picture to help, or choose your own colours!",
};

// ───────── Page pieces ─────────

function logo(doc: SheetDoc) {
  if (!HOW_TO_DRAW_LOGO) return;
  const s = 16;
  const x = doc.width - SAFE - 72,
    y = SAFE + 2;
  doc.items.push({ type: "path", d: GLYPHS.t!.d, x: x + 3, y: y + 1, scale: s * 0.0064 * 1.1, stroke: "#1F4FD1", width: 2 });
  text(doc, "TraceTots", x + 14, y + 12, 10, { bold: true, color: INK.muted });
}

function start(paper: PaperSize, title: string, f: DrawFormat) {
  const doc = createDoc(paper, title);
  const top = header(doc, title, INSTRUCTION[f]);
  logo(doc);
  return { doc, top, x0: SAFE + 6, x1: doc.width - SAFE - 6, bottom: doc.height - SAFE - 4 };
}

function badge(doc: SheetDoc, x: number, y: number, n: number | string, r = 13) {
  doc.items.push({ type: "circle", cx: x, cy: y, r, fill: INK.text });
  text(doc, String(n), x, y + r * 0.42, r * 1.15, { bold: true, align: "center", color: "#FFFFFF" });
}

/** Short instruction under a panel, wrapped to two lines. */
function caption(doc: SheetDoc, value: string, cx: number, y: number, maxW: number, size = 11.5) {
  const per = Math.floor(maxW / (size * 0.5));
  const words = value.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > per) {
      lines.push(line.trim());
      line = w;
    } else line += " " + w;
  }
  lines.push(line.trim());
  lines.slice(0, 2).forEach((l, i) => text(doc, l, cx, y + i * size * 1.3, size, { align: "center" }));
}

function box(doc: SheetDoc, x: number, y: number, w: number, h: number, label?: string) {
  doc.items.push({ type: "rect", x, y, w, h, radius: 12, stroke: INK.muted, width: 1.4 });
  if (label) text(doc, label, x + 14, y + 22, 12, { color: INK.muted });
}

function grid4(doc: SheetDoc, x: number, y: number, size: number, labels = true) {
  const c = size / 4;
  for (let i = 0; i <= 4; i++) {
    doc.items.push({ type: "line", x1: x + i * c, y1: y, x2: x + i * c, y2: y + size, stroke: INK.ruling, width: i % 4 ? 1 : 1.6 });
    doc.items.push({ type: "line", x1: x, y1: y + i * c, x2: x + size, y2: y + i * c, stroke: INK.ruling, width: i % 4 ? 1 : 1.6 });
  }
  if (!labels) return;
  for (let i = 0; i < 4; i++) {
    text(doc, "ABCD"[i]!, x + c * i + c / 2, y - 6, 11, { align: "center", color: INK.muted });
    text(doc, String(i + 1), x - 10, y + c * i + c / 2 + 4, 11, { align: "center", color: INK.muted });
  }
}

// ───────── Formats ─────────

function stepsPage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "steps");
  const n = d.steps.length;
  const cells = n % 2 ? n + 1 : n; // odd: last cell is "your turn"
  const cols = 2,
    rows = cells / 2;
  const cw = (x1 - x0) / cols,
    ch = (bottom - top) / rows;
  for (let i = 0; i < cells; i++) {
    const x = x0 + (i % cols) * cw,
      y = top + Math.floor(i / cols) * ch;
    doc.items.push({ type: "rect", x: x + 4, y: y + 4, w: cw - 8, h: ch - 8, radius: 12, stroke: INK.ruling, width: 1.2 });
    if (i >= n) {
      text(doc, "Your turn! Draw it here.", x + cw / 2, y + 28, 13, { bold: true, align: "center" });
      continue;
    }
    badge(doc, x + 24, y + 24, i + 1);
    const size = Math.min(cw - 50, ch - 64);
    drawSteps(doc, d, x + (cw - size) / 2, y + 12, size, i === n - 1 ? { kind: "finished" } : { kind: "step", upto: i + 1 });
    caption(doc, i === n - 1 ? `${d.instructions[i] ?? ""} Finished!` : d.instructions[i] ?? "", x + cw / 2, y + ch - 34, cw - 30);
  }
  return doc;
}

function stepsPracticePage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "steps-practice");
  const n = d.steps.length;
  const perRow = n <= 4 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const cw = (x1 - x0) / perRow;
  const ch = Math.min(cw + 14, 128);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i % perRow) * cw,
      y = top + Math.floor(i / perRow) * ch;
    doc.items.push({ type: "rect", x: x + 3, y: y + 3, w: cw - 6, h: ch - 6, radius: 10, stroke: INK.ruling, width: 1 });
    badge(doc, x + 16, y + 16, i + 1, 10);
    const size = Math.min(cw - 24, ch - 22);
    drawSteps(doc, d, x + (cw - size) / 2, y + 10, size, i === n - 1 ? { kind: "finished" } : { kind: "step", upto: i + 1 });
  }
  const by = top + rows * ch + 14;
  box(doc, x0, by, x1 - x0, bottom - by, "Now draw it yourself!");
  return doc;
}

function traceDrawPage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "trace-draw");
  const h = (bottom - top - 14) / 2;
  box(doc, x0, top, x1 - x0, h, "1. Trace");
  const size = h - 30;
  drawSteps(doc, d, (doc.width - size) / 2, top + 18, size, { kind: "dotted" });
  box(doc, x0, top + h + 14, x1 - x0, h, "2. Now draw it on your own");
  return doc;
}

function gridPage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "grid");
  const size = Math.min(x1 - x0 - 30, (bottom - top - 50) / 2);
  const gx = (doc.width - size) / 2;
  grid4(doc, gx, top + 16, size);
  drawSteps(doc, d, gx + size * 0.04, top + 16 + size * 0.04, size * 0.92, { kind: "finished" });
  grid4(doc, gx, top + 16 + size + 34, size);
  return doc;
}

function symmetryPage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "symmetry");
  const size = Math.min(x1 - x0, bottom - top - 20);
  const x = (doc.width - size) / 2,
    y = top + 10;
  drawSteps(doc, d, x, y, size, { kind: "finished" });
  // Hide the right half, then add a light grid there to help.
  const [vx, , vw] = d.viewBox;
  const scale = size / Math.max(d.viewBox[2], d.viewBox[3]);
  const mid = x + (size - vw * scale) / 2 + (vx + vw / 2 - vx) * scale;
  doc.items.push({ type: "rect", x: mid + lineWidth(size) * 0.6, y: y - 4, w: x + size - mid + 4, h: size + 8, fill: "#FFFFFF" });
  for (let gx = mid + size / 10; gx < x + size; gx += size / 10) doc.items.push({ type: "line", x1: gx, y1: y, x2: gx, y2: y + size, stroke: "#E3E8EF", width: 0.8 });
  for (let gy = y + size / 10; gy < y + size; gy += size / 10) doc.items.push({ type: "line", x1: mid, y1: gy, x2: x + size, y2: gy, stroke: "#E3E8EF", width: 0.8 });
  doc.items.push({ type: "line", x1: mid, y1: y - 6, x2: mid, y2: y + size + 6, stroke: "#E8807A", width: 1.6, dash: [6, 5] });
  return doc;
}

function colourPage(d: DrawingData, paper: PaperSize, title: string) {
  const { doc, top, x0, x1, bottom } = start(paper, title, "colour");
  const ref = hasColours(d) ? 96 : 0;
  const size = Math.min(x1 - x0, bottom - top - (ref ? ref * 0.55 : 0));
  drawSteps(doc, d, (doc.width - size) / 2, bottom - size, size, { kind: "finished" });
  if (ref) {
    const rx = x1 - ref,
      ry = top + 2;
    doc.items.push({ type: "rect", x: rx - 6, y: ry - 6, w: ref + 12, h: ref + 12, radius: 10, stroke: INK.ruling, width: 1 });
    drawSteps(doc, d, rx, ry, ref, { kind: "coloured" });
  }
  return doc;
}

const BUILD: Record<DrawFormat, (d: DrawingData, paper: PaperSize, title: string) => SheetDoc> = {
  steps: stepsPage,
  "steps-practice": stepsPracticePage,
  "trace-draw": traceDrawPage,
  grid: gridPage,
  symmetry: symmetryPage,
  colour: colourPage,
};

/** Builds one format of a drawing (used by the generator, the editor preview and workbooks). */
export function buildDrawingPage(d: DrawingData, f: DrawFormat, paper: PaperSize) {
  return BUILD[f](d, paper, formatTitle(d, f, paper === "LETTER"));
}

export const howToDrawGenerator: Generator = {
  section: "how-to-draw",
  name: "How to Draw",
  description: "Step-by-step drawing pages: simple animals, nature, things and seasonal pictures built from shapes children know.",
  category: "drawing",
  subject: "art-motor",
  target: 200,
  prepare: async () => {
    await loadDrawings();
  },
  combos: () =>
    drawings().flatMap((d) =>
      FORMAT_KEYS.flatMap((f) => {
        const ages = formatAges(d, f);
        return ages.length ? [{ ageGroup: ages[0]!, theme: d.slug, difficulty: d.difficulty, variant: f }] : [];
      }),
    ),
  spec: ({ theme, variant }) => {
    const d = drawingBySlug(theme);
    if (!d) throw new Error(`Unknown drawing ${theme}`);
    const f = variant as DrawFormat;
    const title = formatTitle(d, f);
    return {
      title,
      slug: `how-to-draw-${d.slug}-${f}`,
      description: `${FORMATS[f].name}: ${title.toLowerCase().startsWith("how") ? "" : `${title}. `}${d.steps.length} easy steps using shapes children know (${d.shapes.slice(0, 3).join(", ")}).`,
      tags: ["how-to-draw", "drawing", d.theme, d.slug, f],
      skills: ["creativity", "pencil-control"],
      grades: formatAges(d, f),
      reviewed: d.reviewed,
      build: (paper) => buildDrawingPage(d, f, paper),
    };
  },
};
