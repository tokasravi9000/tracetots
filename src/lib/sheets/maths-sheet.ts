/**
 * Maths practice sheet and its answer key. Client-safe: the live preview and the PDF
 * draw the same SheetDocs from the same seed, so questions and answers always match.
 * No branding (like every TraceTots sheet). Content stays above the school footer.
 */
import { createDoc, INK, type PaperSize, type SheetDoc } from "./doc";
import { MARGIN, shape } from "./blocks";
import { COUNTING_PICTURES, type ShapeName } from "./shapes";
import {
  GRADES,
  LEVEL_INFO,
  OPERATION_INFO,
  answerText,
  generateQuestions,
  layoutFor,
  questionText,
  type Grade,
  type Layout,
  type MathsOptions,
  type Question,
  type SheetPart,
} from "@/lib/maths/generate";
import { MATHS_WORDS, instructionFor, type MathsLanguage } from "@/lib/maths/text";

export type MathsSheetOptions = MathsOptions & {
  layout: "horizontal" | "vertical";
  nameLine: boolean;
  language: MathsLanguage;
  paper: PaperSize;
  /** Class of a mixed sheet (for its title). */
  grade?: Grade;
};

/** "Addition: sums up to 10", "Mixed maths for Class 3". */
export function mathsSheetTitle(parts: SheetPart[], grade?: Grade) {
  if (parts.length > 1) {
    const g = GRADES.find((x) => x.slug === grade)?.name;
    return g ? `Mixed maths for ${g}` : "Mixed maths";
  }
  const { op, level } = parts[0]!;
  return `${OPERATION_INFO[op].name}: ${LEVEL_INFO[op][level].label}`;
}

/** Keeps clear of the School footer (drawn from height − 34). */
const bottomOf = (doc: SheetDoc) => doc.height - 46;
const PICTURES: ShapeName[] = COUNTING_PICTURES.filter((p) => p !== "car");

type Draw = (doc: SheetDoc, x: number, y: number, w: number, h: number) => void;
type Cell = { w: number; h: number; draw: Draw };
type Row = { h: number; stretch: boolean; draw: (doc: SheetDoc, y: number, h: number) => void };

function text(
  doc: SheetDoc,
  value: string,
  x: number,
  y: number,
  size: number,
  o: { color?: string; bold?: boolean; align?: "left" | "center" | "right" } = {},
) {
  doc.items.push({
    type: "text",
    text: value,
    x,
    y,
    size,
    color: o.color ?? INK.text,
    weight: o.bold ? "bold" : "regular",
    align: o.align,
  });
}
/** Width of Andika text without font files (so it works in the browser too): digits and signs are
 * 0.586 em, a space 0.269 em (measured); other letters are rounded up to 0.6 em. */
const textWidth = (value: string, size: number) =>
  [...value].reduce((w, c) => w + (c === " " ? 0.269 : /[0-9+−×÷=]/.test(c) ? 0.586 : 0.6), 0) * size;
/** Font size for one line of text: `max`, or smaller so it fits `width`. */
const fit = (value: string, max: number, width: number) => Math.min(max, width / textWidth(value, 1));
const box = (doc: SheetDoc, x: number, y: number, size: number) =>
  doc.items.push({ type: "rect", x, y, w: size, h: size, radius: 6, stroke: INK.muted, width: 1.25 });
/** The question number, centred on `mid` (the middle of the question's text or pictures). */
const NUMBER_SIZE = 11;
const number = (doc: SheetDoc, n: number, x: number, mid: number) =>
  text(doc, `${n}.`, x, mid + NUMBER_SIZE * 0.35, NUMBER_SIZE, { color: INK.muted, bold: true });
/** Middle of a line of digits whose baseline is `base` (digits are about 0.7 em tall). */
const digitMid = (base: number, size: number) => base - size * 0.35;

function sheetHeader(doc: SheetDoc, title: string, instruction: string, language: MathsLanguage, nameLine: boolean) {
  const w = MATHS_WORDS[language];
  const right = doc.width - MARGIN;
  const cw = doc.width - MARGIN * 2;
  text(doc, title, MARGIN, 72, fit(title, 22, cw), { bold: true });
  text(doc, instruction, MARGIN, 92, fit(instruction, 12.5, cw), { color: INK.muted });
  if (!nameLine) return 108;
  text(doc, w.name, MARGIN, 122, 11, { color: INK.muted });
  doc.items.push({ type: "line", x1: MARGIN + 38, y1: 124, x2: MARGIN + 270, y2: 124, stroke: INK.muted, width: 0.75 });
  text(doc, w.date, right - 164, 122, 11, { color: INK.muted });
  doc.items.push({ type: "line", x1: right - 126, y1: 124, x2: right, y2: 124, stroke: INK.muted, width: 0.75 });
  return 140;
}

// ───────── One question ─────────

function cellFor(q: Question, layout: Layout, n: number, s: number): Cell {
  const dw = s * 0.62; // one digit column
  const lineH = s * 1.45;
  const sign = OPERATION_INFO[q.op].sign;

  if (layout === "picture") return pictureCell(q, n);

  if (layout === "horizontal") {
    const expr = `${questionText(q)} =`;
    const answerW = Math.max(2.6, answerText(q).length * 0.75) * s;
    return {
      w: 22 + textWidth(expr, s) + 8 + answerW + 12,
      h: 14 + lineH,
      draw: (doc, x, y) => {
        const base = y + 10 + s;
        number(doc, n, x, digitMid(base, s));
        text(doc, expr, x + 22, base, s);
        const lx = x + 22 + textWidth(expr, s) + 8;
        doc.items.push({
          type: "line",
          x1: lx,
          y1: base + 4,
          x2: lx + answerW,
          y2: base + 4,
          stroke: INK.muted,
          width: 1,
        });
      },
    };
  }

  const nums = q.operands.map(String);
  if (layout === "long-division") {
    const [dvd, dvs] = nums as [string, string];
    const steps = dvd.length - dvs.length + 1;
    return {
      w: 22 + (dvs.length + 1.2 + dvd.length + 0.6) * dw + 10,
      h: 14 + lineH * 2 + steps * 2 * lineH * 0.8 + lineH * 0.6,
      draw: (doc, x, y) => {
        const bar = y + 10 + lineH; // quotient goes above this line
        const base = bar + lineH * 0.78;
        number(doc, n, x, digitMid(base, s));
        const bx = x + 22 + (dvs.length + 0.5) * dw;
        [...dvs].forEach((d, j) => text(doc, d, x + 22 + (j + 0.5) * dw, base, s, { align: "center" }));
        doc.items.push({
          type: "path",
          d: `M${bx} ${bar} C${bx + dw * 0.45} ${bar + lineH * 0.3} ${bx + dw * 0.45} ${bar + lineH * 0.75} ${bx} ${bar + lineH}`,
          x: 0,
          y: 0,
          scale: 1,
          stroke: INK.text,
          width: 1.4,
        });
        doc.items.push({
          type: "line",
          x1: bx,
          y1: bar,
          x2: bx + (dvd.length + 1.1) * dw,
          y2: bar,
          stroke: INK.text,
          width: 1.4,
        });
        [...dvd].forEach((d, j) => text(doc, d, bx + (j + 1.05) * dw, base, s, { align: "center" }));
      },
    };
  }

  // Vertical (column) sums: digits in columns, sign on the last row, a line, space for the answer.
  const width = Math.max(...nums.map((v) => v.length), answerText(q).length);
  const cols = width + 1.5; // digits, a gap, then the sign
  const carry = lineH * 0.7; // room for carried/borrowed digits (same for every column sum, so rows line up)
  const partials = q.op === "multiply" && q.operands[1]! >= 10 ? String(q.operands[1]).length : 0;
  const work = partials ? partials * lineH + lineH * 0.3 + lineH : lineH;
  return {
    w: 22 + cols * dw + 14,
    h: 12 + carry + nums.length * lineH + lineH * 0.3 + work + 6,
    draw: (doc, x, y, w) => {
      const xr = x + Math.min(w - 10, 22 + cols * dw + 6); // right edge of the digits
      let base = y + 10 + carry;
      // Middle of the numbers being added (first row to the row with the sign).
      const first = base + lineH * 0.78;
      number(doc, n, x, digitMid((first + first + (nums.length - 1) * lineH) / 2, s));
      nums.forEach((v, k) => {
        base += lineH;
        [...v]
          .reverse()
          .forEach((d, j) => text(doc, d, xr - (j + 0.5) * dw, base - lineH * 0.22, s, { align: "center" }));
        if (k === nums.length - 1) text(doc, sign, xr - (cols - 0.6) * dw, base - lineH * 0.22, s, { align: "center" });
      });
      const line = (yy: number) =>
        doc.items.push({ type: "line", x1: xr - cols * dw, y1: yy, x2: xr, y2: yy, stroke: INK.text, width: 1.4 });
      line(base + lineH * 0.1);
      if (partials) line(base + lineH * 0.1 + partials * lineH + lineH * 0.2);
    },
  };
}

/** Level 1: pictures to add, cross out, put in equal groups or share. */
function pictureCell(q: Question, n: number): Cell {
  const p = PICTURES[(n * 3 + q.operands[0]!) % PICTURES.length]!;
  const s = 18;
  const size = 26;
  return {
    w: 250,
    h: 116,
    draw: (doc, x, y, w, h) => {
      const left = x + 22;
      const mid = y + h / 2 + 4;
      const row = (count: number, x0: number, top: number, sz: number, perLine = 10) => {
        for (let i = 0; i < count; i++)
          shape(doc, p, x0 + (i % perLine) * (sz + 3), top + Math.floor(i / perLine) * (sz + 3), sz);
        return x0 + Math.min(count, perLine) * (sz + 3);
      };
      const [a, b] = q.operands as [number, number];
      if (q.op === "add") {
        let cx = row(a, left, mid - size / 2, size) + 6;
        text(doc, "+", cx + 6, mid + 6, s, { align: "center" });
        cx = row(b, cx + 16, mid - size / 2, size) + 6;
        text(doc, "=", cx + 6, mid + 6, s, { align: "center" });
        box(doc, cx + 18, mid - 15, 30);
        number(doc, n, x, mid);
      } else if (q.op === "subtract") {
        row(a, left, y + 18, 24);
        const expr = `${a} − ${b} =`;
        text(doc, expr, left, y + 78, s);
        box(doc, left + textWidth(expr, s) + 8, y + 58, 28);
        number(doc, n, x, y + 52);
      } else if (q.op === "multiply") {
        // a groups of b, each group in a circle, then "b + b + … =".
        const d = Math.min(52, (w - 30) / a - 6);
        const sz = d * 0.34;
        // Up to 5 pictures inside a circle: two rows of 2, the 5th in the middle.
        const spots = [
          [-0.55, -0.55],
          [0.55, -0.55],
          [-0.55, 0.55],
          [0.55, 0.55],
          [0, 0],
        ].slice(0, b);
        if (b === 1) spots[0] = [0, 0];
        if (b === 3) spots[2] = [0, 0.55];
        for (let g = 0; g < a; g++) {
          const cx = left + g * (d + 6) + d / 2;
          const cy = y + 16 + d / 2;
          doc.items.push({ type: "circle", cx, cy, r: d / 2, stroke: INK.muted, width: 1 });
          for (const [dx, dy] of spots) shape(doc, p, cx + dx! * sz * 0.95 - sz / 2, cy + dy! * sz * 0.95 - sz / 2, sz);
        }
        const expr = `${Array(a).fill(b).join(" + ")} =`;
        const es = Math.min(s, (w - 70) / (expr.length * 0.58));
        text(doc, expr, left, y + 98, es);
        box(doc, left + textWidth(expr, es) + 8, y + 78, 28);
        number(doc, n, x, (y + 16 + y + 106) / 2);
      } else {
        // Share a pictures on b plates.
        row(a, left, y + 16, 14, 10);
        const top = y + 16 + Math.ceil(a / 10) * 17 + 8;
        for (let g = 0; g < b; g++)
          doc.items.push({
            type: "circle",
            cx: left + 15 + g * 36,
            cy: top + 15,
            r: 15,
            stroke: INK.muted,
            width: 1,
            dash: [3, 3],
          });
        const expr = `${a} ÷ ${b} =`;
        text(doc, expr, left, top + 52, 16);
        box(doc, left + textWidth(expr, 16) + 6, top + 34, 24);
        number(doc, n, x, (y + 16 + top + 58) / 2);
      }
    },
  };
}

/** Breaks a word problem into lines that fit `width`. */
function wrap(value: string, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(" ")) {
    if (line && textWidth(`${line} ${word}`, size) > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

// ───────── Pages ─────────

/** Places rows on pages (a new page when one is full), stretching rows to use spare room. */
function paginate(rows: Row[], first: SheetDoc, firstTop: number, nextPage: () => { doc: SheetDoc; top: number }) {
  const pages = [{ doc: first, top: firstTop, rows: [] as Row[] }];
  let used = firstTop;
  for (const row of rows) {
    const page = pages[pages.length - 1]!;
    if (used + row.h > bottomOf(page.doc) && page.rows.length) {
      const next = nextPage();
      pages.push({ ...next, rows: [] });
      used = next.top;
    }
    pages[pages.length - 1]!.rows.push(row);
    used += row.h;
  }
  for (const page of pages) {
    const spare = bottomOf(page.doc) - page.top - page.rows.reduce((s, r) => s + r.h, 0);
    const stretchy = page.rows.filter((r) => r.stretch);
    let y = page.top;
    for (const row of page.rows) {
      const h = row.h + (row.stretch && spare > 0 ? Math.min(spare / stretchy.length, row.h * 0.6) : 0);
      row.draw(page.doc, y, h);
      y += h;
    }
  }
  return pages.map((p) => p.doc);
}

const LAYOUT_ORDER: Layout[] = ["picture", "vertical", "horizontal", "long-division"];
const MAX_COLS: Record<Layout, number> = { picture: 2, vertical: 5, horizontal: 3, "long-division": 4 };

export function buildMathsSheet(o: MathsSheetOptions): { pages: SheetDoc[]; answers: SheetDoc; questions: Question[] } {
  // Same layout together (a mixed sheet would otherwise jumble column sums and one-line sums),
  // word problems last. The numbers on the sheet and in the answer key follow this order.
  const rank = (q: Question) => (q.wordProblem ? 99 : LAYOUT_ORDER.indexOf(layoutFor(q, o.layout)));
  const questions = generateQuestions(o).sort((a, b) => rank(a) - rank(b));
  const title = mathsSheetTitle(o.parts, o.grade);
  const words = MATHS_WORDS[o.language];
  const hasRemainder = questions.some((q) => q.remainder > 0);
  const instruction = instructionFor(
    o.language,
    o.parts.map((p) => p.op),
    layoutFor(questions[0]!, o.layout),
    hasRemainder,
  );

  // Younger levels get bigger numbers; 30 questions get a little smaller.
  const youngest = Math.min(...questions.map((q) => q.level));
  const size =
    (youngest <= 2 ? 24 : youngest === 3 ? 21 : 18) *
    (questions.length >= 30 ? 0.85 : questions.length >= 20 ? 0.92 : 1);

  const first = createDoc(o.paper, title);
  const top = sheetHeader(first, title, instruction, o.language, o.nameLine) + 6;
  const cw = first.width - MARGIN * 2;
  // A little smaller text when that saves a page (no lone question on a page of its own).
  const scales = [1, 0.92, 0.85, 0.78].map((f) => buildRows(questions, o, size * f, cw, words.answer));
  const fewest = Math.min(...scales.map((r) => pagesNeeded(r, top, bottomOf(first))));
  const rows = scales.find((r) => pagesNeeded(r, top, bottomOf(first)) === fewest)!;

  let pageNo = 1;
  const pages = paginate(rows, first, top, () => {
    const doc = createDoc(o.paper, title);
    pageNo++;
    text(doc, `${title} (${pageNo})`, MARGIN, 64, fit(`${title} (${pageNo})`, 16, cw), { bold: true });
    return { doc, top: CONTINUED_TOP };
  });

  return { pages, answers: answerKey(o.paper, title, questions, o.language), questions };
}

const CONTINUED_TOP = 84;

/** How many pages these rows take (same rule as paginate). */
function pagesNeeded(rows: Row[], firstTop: number, bottom: number) {
  let pages = 1;
  let used = firstTop;
  let onPage = 0;
  for (const row of rows) {
    if (used + row.h > bottom && onPage) {
      pages++;
      used = CONTINUED_TOP;
      onPage = 0;
    }
    used += row.h;
    onPage++;
  }
  return pages;
}

/** One grid per layout, then word problems (full width). */
function buildRows(questions: Question[], o: MathsSheetOptions, s: number, cw: number, answerLabel: string): Row[] {
  const rows: Row[] = [];
  for (const layout of LAYOUT_ORDER) {
    const group = questions
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => !q.wordProblem && layoutFor(q, o.layout) === layout);
    if (!group.length) continue;
    const cells = group.map(({ q, i }) => cellFor(q, layout, i + 1, s));
    const cellW = Math.max(...cells.map((c) => c.w));
    const maxCols = layout === "horizontal" && group.length < 30 ? 2 : MAX_COLS[layout];
    const cols = Math.max(1, Math.min(maxCols, Math.floor(cw / cellW)));
    const colW = cw / cols;
    const cellH = Math.max(...cells.map((c) => c.h));
    for (let r = 0; r < cells.length; r += cols) {
      const slice = cells.slice(r, r + cols);
      rows.push({
        h: cellH,
        stretch: true,
        draw: (doc, y, h) => slice.forEach((c, k) => c.draw(doc, MARGIN + k * colW, y, colW, h)),
      });
    }
  }
  const ws = Math.max(13, s * 0.68);
  questions.forEach((q, i) => {
    if (!q.wordProblem) return;
    const lines = wrap(q.wordProblem, ws, cw - 30);
    rows.push({
      h: 14 + lines.length * ws * 1.3 + 26,
      stretch: true,
      draw: (doc, y, h) => {
        const firstMid = y + 10 + ws - ws * 0.35;
        number(doc, i + 1, MARGIN, firstMid + ((lines.length - 1) * ws * 1.3) / 2);
        lines.forEach((line, k) => text(doc, line, MARGIN + 22, y + 10 + ws + k * ws * 1.3, ws));
        const ay = y + h - 14;
        text(doc, answerLabel, doc.width - MARGIN - 190, ay, 12, { color: INK.muted });
        doc.items.push({
          type: "line",
          x1: doc.width - MARGIN - 140,
          y1: ay + 2,
          x2: doc.width - MARGIN,
          y2: ay + 2,
          stroke: INK.muted,
          width: 0.75,
        });
      },
    });
  });
  return rows;
}

/** The answer key: every question with its answer (division: quotient and remainder). */
function answerKey(paper: PaperSize, title: string, questions: Question[], language: MathsLanguage) {
  const w = MATHS_WORDS[language];
  const doc = createDoc(paper, `${w.answerKey}: ${title}`);
  text(doc, `${w.answerKey}: ${title}`, MARGIN, 72, fit(`${w.answerKey}: ${title}`, 18, doc.width - MARGIN * 2), {
    bold: true,
  });
  let top = 96;
  if (questions.some((q) => q.remainder > 0)) {
    text(doc, w.remainderNote, MARGIN, 92, 11, { color: INK.muted });
    top = 112;
  }
  const lines = questions.map((q, i) => `${i + 1}.  ${questionText(q)} = ${answerText(q)}`);
  const size = 12;
  const cw = doc.width - MARGIN * 2;
  const longest = Math.max(...lines.map((l) => textWidth(l, size)));
  const cols = Math.max(1, Math.min(3, Math.floor(cw / (longest + 16))));
  const perCol = Math.ceil(lines.length / cols);
  const rowH = Math.min(22, (bottomOf(doc) - top) / perCol);
  lines.forEach((line, i) =>
    text(doc, line, MARGIN + Math.floor(i / perCol) * (cw / cols), top + 14 + (i % perCol) * rowH, size, {
      bold: false,
    }),
  );
  return doc;
}
