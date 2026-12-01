/**
 * Worksheet templates. Each returns a SheetDoc that can be written as PDF or SVG.
 * Client-safe, so the same templates can power live previews (phase 3).
 */
import { createDoc, INK, type PaperSize, type SheetDoc } from "./doc";
import {
  MARGIN,
  answerBox,
  contentWidth,
  header,
  marginLine,
  practiceRow,
  shape,
  strokeText,
  strokeTextWidth,
} from "./blocks";
import { SHAPES, SUN_BODY, SUN_RAYS, type ShapeName } from "./shapes";

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Available content height below the header, keeping a clear bottom margin. */
const bottom = (doc: SheetDoc) => doc.height - 48;

// ───────── Letters ─────────

export function letterTracingSheet(paper: PaperSize, letter: string): SheetDoc {
  const upper = letter.toUpperCase();
  const lower = letter.toLowerCase();
  const doc = createDoc(paper, `Trace the letter ${upper}`);
  let y = header(
    doc,
    `Trace the letter ${upper} ${lower}`,
    "Start at the green dot. Trace each letter, then write your own.",
  );
  marginLine(doc);

  // Big model pair with dashed copies.
  y += 14;
  practiceRow(doc, `${upper}${lower}`, y, 84, { copies: 3 });
  y += 84 * 1.4 + 26;

  const cap = 50;
  const step = cap * 1.4 + 24;
  const rows: { text: string; copies?: number }[] = [
    { text: upper },
    { text: upper },
    { text: lower },
    { text: lower },
    { text: `${upper}${lower}`, copies: 1 },
  ];
  for (const row of rows) {
    if (y + cap * 1.4 > bottom(doc)) break;
    practiceRow(doc, row.text, y, cap, { copies: row.copies });
    y += step;
  }
  return doc;
}

// ───────── Numbers ─────────

export function numberTracingSheet(paper: PaperSize, n: number, picture: ShapeName): SheetDoc {
  const word = NUMBER_WORDS[n] ?? String(n);
  const doc = createDoc(paper, `Trace the number ${n}`);
  let y = header(
    doc,
    `Trace the number ${n}`,
    `Trace the ${n}s. Then colour ${word} ${n === 1 ? SHAPES[picture].label : SHAPES[picture].plural}.`,
  );

  // Big dashed number + its word, and the right number of pictures.
  const bigCap = 150;
  y += 10;
  strokeText(doc, String(n), MARGIN + 10, y, bigCap, "trace");
  doc.items.push({
    type: "text",
    text: word,
    x: MARGIN + 10,
    y: y + bigCap + 34,
    size: 22,
    weight: "bold",
    color: INK.text,
  });

  // Pictures fill the area right of the big number, smaller when there are more of them.
  const perLine = n <= 4 || n >= 10 ? 4 : 5;
  const picSize = n <= 4 ? 70 : n <= 5 ? 58 : 50;
  const picAreaX = MARGIN + 10 + strokeTextWidth(String(n), bigCap) + 36;
  for (let i = 0; i < n; i++) {
    const col = i % perLine;
    const row = Math.floor(i / perLine);
    shape(doc, picture, picAreaX + col * (picSize + 14), y + 10 + row * (picSize + 16), picSize);
  }

  y += bigCap + 64;
  const cap = 56;
  for (let r = 0; r < 4 && y + cap * 1.4 <= bottom(doc); r++) {
    practiceRow(doc, String(n), y, cap, { model: r === 0 });
    y += cap * 1.4 + 22;
  }
  return doc;
}

export function numbersOneToTenSheet(paper: PaperSize): SheetDoc {
  const doc = createDoc(paper, "Trace the numbers 1 to 10");
  let y = header(doc, "Trace the numbers 1 to 10", "Say each number out loud as you trace it.");
  const cap = paper === "A4" ? 38 : 34;
  const step = (bottom(doc) - y - 6) / 10;
  y += 6;
  for (let n = 1; n <= 10; n++) {
    practiceRow(doc, String(n), y, cap, { copies: 6 });
    y += step;
  }
  return doc;
}

// ───────── Pencil control patterns ─────────

export type Pattern = "straight" | "zigzag" | "wave" | "loops" | "humps" | "castle" | "slanting";

export function patternPath(pattern: Pattern, x0: number, x1: number, yMid: number, h: number) {
  const top = yMid - h / 2;
  const base = yMid + h / 2;
  switch (pattern) {
    case "straight":
      return `M${x0} ${yMid} L${x1} ${yMid}`;
    case "zigzag": {
      const step = h * 0.9;
      let d = `M${x0} ${base}`;
      let up = true;
      for (let x = x0 + step; x <= x1; x += step, up = !up) d += ` L${x} ${up ? top : base}`;
      return d;
    }
    case "wave": {
      const step = h * 1.3;
      let d = `M${x0} ${yMid}`;
      let up = true;
      for (let x = x0; x + step <= x1; x += step, up = !up) {
        const peak = up ? top - h * 0.15 : base + h * 0.15;
        d += ` C${x + step * 0.35} ${peak} ${x + step * 0.65} ${peak} ${x + step} ${yMid}`;
      }
      return d;
    }
    case "loops": {
      const step = h * 0.75;
      let d = `M${x0} ${base}`;
      for (let x = x0; x + step * 1.4 <= x1; x += step) {
        d += ` C${x + step * 0.9} ${base} ${x + step * 1.25} ${top} ${x + step * 0.7} ${top}`;
        d += ` C${x + step * 0.15} ${top} ${x + step * 0.45} ${base} ${x + step * 1.3} ${base}`;
      }
      return d;
    }
    case "slanting": {
      // Separate "/" strokes, each traced bottom-left to top-right.
      const step = h * 0.7;
      let d = "";
      for (let x = x0; x + h * 0.55 <= x1; x += step) d += `M${x} ${base} L${x + h * 0.55} ${top} `;
      return d.trim();
    }
    case "humps": {
      const step = h * 1.2;
      let d = `M${x0} ${base}`;
      for (let x = x0; x + step <= x1; x += step)
        d += ` C${x} ${top - h * 0.3} ${x + step} ${top - h * 0.3} ${x + step} ${base}`;
      return d;
    }
    case "castle": {
      const step = h * 0.8;
      let d = `M${x0} ${base}`;
      let up = true;
      for (let x = x0; x + step <= x1; x += step, up = !up) {
        const y = up ? top : base;
        d += ` L${x} ${y} L${x + step} ${y}`;
      }
      return d;
    }
  }
}

const PATTERN_COPY: Record<Pattern, { title: string; instruction: string }> = {
  straight: { title: "Straight lines", instruction: "Help each one reach its friend. Trace from left to right." },
  zigzag: { title: "Zigzag lines", instruction: "Trace the zigzags from left to right. Up, down, up, down!" },
  wave: { title: "Wavy lines", instruction: "Trace the waves slowly from left to right." },
  loops: { title: "Loops", instruction: "Trace the loops from left to right without lifting your pencil." },
  humps: { title: "Bridges", instruction: "Trace the bridges from left to right. Over, down, over, down!" },
  castle: { title: "Castle walls", instruction: "Trace the castle walls: up, across, down, across." },
  slanting: { title: "Slanting lines", instruction: "Trace each slanting line from the bottom to the top." },
};

const PATTERN_PAIRS: [ShapeName, ShapeName][] = [
  ["fish", "star"],
  ["cat", "ball"],
  ["sun", "flower"],
  ["apple", "heart"],
  ["star", "fish"],
  ["ball", "cat"],
  ["duck", "tree"],
  ["car", "house"],
];

export function patternSheet(paper: PaperSize, pattern: Pattern): SheetDoc {
  const copy = PATTERN_COPY[pattern];
  const doc = createDoc(paper, copy.title);
  let y = header(doc, copy.title, copy.instruction);
  const icon = 44;
  const rows = 6;
  const step = (bottom(doc) - y) / rows;
  const x0 = MARGIN + icon + 10;
  const x1 = doc.width - MARGIN - icon - 10;

  for (let r = 0; r < rows; r++) {
    const yMid = y + step / 2;
    const [from, to] = PATTERN_PAIRS[r % PATTERN_PAIRS.length]!;
    shape(doc, from, MARGIN, yMid - icon / 2, icon);
    shape(doc, to, doc.width - MARGIN - icon, yMid - icon / 2, icon);
    doc.items.push({
      type: "path",
      d: patternPath(pattern, x0, x1, yMid, Math.min(54, step * 0.5)),
      x: 0,
      y: 0,
      scale: 1,
      stroke: INK.trace,
      width: 2.6,
      dash: [4, 6],
    });
    doc.items.push({
      type: "circle",
      cx: x0,
      cy: pattern === "straight" ? yMid : yMid + (pattern === "wave" ? 0 : Math.min(54, step * 0.5) / 2),
      r: 4,
      fill: "#2E9E5B",
    });
    y += step;
  }
  return doc;
}

// ───────── Counting ─────────

/** Draws `count` pictures in a tidy grid, vertically centred on `centerY`. */
function pictureGroup(
  doc: SheetDoc,
  picture: ShapeName,
  count: number,
  x: number,
  centerY: number,
  size: number,
  perLine = 5,
) {
  const lines = Math.ceil(count / perLine);
  const top = centerY - (lines * (size + 8) - 8) / 2;
  for (let i = 0; i < count; i++) {
    shape(doc, picture, x + (i % perLine) * (size + 8), top + Math.floor(i / perLine) * (size + 8), size);
  }
}

export function countAndWriteSheet(paper: PaperSize, picture: ShapeName, counts: number[]): SheetDoc {
  const plural = SHAPES[picture].plural;
  const doc = createDoc(paper, `Count the ${plural}`);
  let y = header(doc, `Count the ${plural}`, `How many ${plural}? Count them and write the number in the box.`);
  const maxCount = Math.max(...counts);
  const lines = Math.ceil(maxCount / 5);
  const step = (bottom(doc) - y) / counts.length;
  const size = Math.min(48, (step - 26) / lines - 8);
  const boxSize = Math.min(70, step - 20);

  for (const count of counts) {
    doc.items.push({
      type: "rect",
      x: MARGIN,
      y: y + 6,
      w: contentWidth(doc) - boxSize - 24,
      h: step - 12,
      radius: 12,
      stroke: INK.ruling,
      width: 1,
    });
    pictureGroup(doc, picture, count, MARGIN + 16, y + step / 2, size);
    answerBox(doc, doc.width - MARGIN - boxSize, y + (step - boxSize) / 2, boxSize);
    y += step;
  }
  return doc;
}

export function countAndCircleSheet(
  paper: PaperSize,
  picture: ShapeName,
  rows: { count: number; options: number[] }[],
): SheetDoc {
  const plural = SHAPES[picture].plural;
  const doc = createDoc(paper, `Count and circle: ${plural}`);
  let y = header(doc, `Count the ${plural}`, "Count the pictures. Then circle the right number.");
  const maxCount = Math.max(...rows.map((r) => r.count));
  const lines = Math.ceil(maxCount / 5);
  const step = (bottom(doc) - y) / rows.length;
  const size = Math.min(46, (step - 26) / lines - 8);
  const optionCap = Math.min(40, step * 0.45);

  for (const row of rows) {
    pictureGroup(doc, picture, row.count, MARGIN + 6, y + step / 2, size);
    let ox = doc.width - MARGIN - row.options.length * 70 + 18;
    for (const option of row.options) {
      const w = strokeTextWidth(String(option), optionCap);
      strokeText(doc, String(option), ox + (34 - w) / 2, y + (step - optionCap) / 2, optionCap, "model");
      ox += 70;
    }
    doc.items.push({
      type: "line",
      x1: MARGIN,
      y1: y + step,
      x2: doc.width - MARGIN,
      y2: y + step,
      stroke: INK.ruling,
      width: 0.75,
      dash: [3, 4],
    });
    y += step;
  }
  return doc;
}

// ───────── Colouring ─────────

export function colourShapesSheet(paper: PaperSize): SheetDoc {
  const doc = createDoc(paper, "Colour the shapes");
  const y0 = header(doc, "Colour the shapes", "Colour each shape. Say its name out loud.");
  const names: ShapeName[] = ["circle", "square", "triangle", "star", "heart", "flower"];
  const cols = 2;
  const cellW = contentWidth(doc) / cols;
  const cellH = (bottom(doc) - y0) / 3;
  const size = Math.min(cellW, cellH) - 60;

  names.forEach((name, i) => {
    const cx = MARGIN + (i % cols) * cellW + cellW / 2;
    const cy = y0 + Math.floor(i / cols) * cellH;
    shape(doc, name, cx - size / 2, cy + 10, size, { width: 3 });
    doc.items.push({
      type: "text",
      text: SHAPES[name].label,
      x: cx,
      y: cy + size + 40,
      size: 18,
      color: INK.text,
      align: "center",
    });
  });
  return doc;
}

export function traceAndColourSunSheet(paper: PaperSize): SheetDoc {
  const doc = createDoc(paper, "Trace and colour the sun");
  const y = header(
    doc,
    "Trace and colour the sun",
    "Trace the sun’s rays. Then colour the sun yellow and the flowers any colour you like.",
  );
  const size = Math.min(contentWidth(doc), 420);
  const x = (doc.width - size) / 2;
  const scale = size / 100;
  doc.items.push(
    { type: "path", d: SUN_BODY, x, y: y + 10, scale, stroke: INK.outline, width: 3.5 },
    { type: "path", d: SUN_RAYS, x, y: y + 10, scale, stroke: INK.trace, width: 3.5, dash: [6, 7] },
  );
  const flowerY = y + size + 30;
  const flowerSize = Math.min(130, bottom(doc) - flowerY);
  const gap = (contentWidth(doc) - flowerSize * 3) / 2;
  for (let i = 0; i < 3; i++)
    shape(doc, "flower", MARGIN + i * (flowerSize + gap), flowerY, flowerSize, { width: 2.5 });
  return doc;
}

// ───────── More colouring & drawing ─────────

/** One big picture to colour, with its word to trace underneath. */
export function colourPictureSheet(paper: PaperSize, picture: ShapeName): SheetDoc {
  const label = SHAPES[picture].label;
  const article = /^[aeiou]/.test(label) ? "an" : "a";
  const doc = createDoc(paper, `Colour the ${label}`);
  const y = header(doc, `Colour the ${label}`, `Colour the ${label}. Then trace the word.`);
  const size = Math.min(contentWidth(doc), bottom(doc) - y - 150);
  shape(doc, picture, (doc.width - size) / 2, y + 6, size, { width: 3.5 });
  const cap = 54;
  const wordY = bottom(doc) - cap * 1.4 - 8;
  doc.items.push({
    type: "text",
    text: `This is ${article} ${label}.`,
    x: MARGIN,
    y: wordY - 18,
    size: 15,
    color: INK.muted,
  });
  practiceRow(doc, label, wordY, cap, { copies: 2 });
  return doc;
}

/** Dashed shapes to trace, then colour. */
export function traceShapesSheet(paper: PaperSize): SheetDoc {
  const doc = createDoc(paper, "Trace the shapes");
  const y0 = header(doc, "Trace the shapes", "Trace each dotted shape. Then colour it in.");
  const names: ShapeName[] = ["circle", "square", "triangle", "star", "heart", "diamond"];
  const cols = 2;
  const cellW = contentWidth(doc) / cols;
  const cellH = (bottom(doc) - y0) / 3;
  const size = Math.min(cellW, cellH) - 56;
  names.forEach((name, i) => {
    const cx = MARGIN + (i % cols) * cellW + cellW / 2;
    const cy = y0 + Math.floor(i / cols) * cellH;
    shape(doc, name, cx - size / 2, cy + 8, size, { stroke: INK.trace, width: 3, dash: [6, 7] });
    doc.items.push({
      type: "text",
      text: SHAPES[name].label,
      x: cx,
      y: cy + size + 36,
      size: 17,
      color: INK.text,
      align: "center",
    });
  });
  return doc;
}

export type DrawingPrompt = "family" | "face" | "house" | "garden";

const DRAWING_COPY: Record<DrawingPrompt, { title: string; instruction: string }> = {
  family: { title: "Draw your family", instruction: "Draw the people who live with you. Who is the tallest?" },
  face: { title: "Draw a happy face", instruction: "Add eyes, a nose, a smile and some hair." },
  house: { title: "Finish the house", instruction: "Trace the house. Then add a door, windows, a sun and you!" },
  garden: { title: "Draw a garden", instruction: "Draw flowers, a tree and a butterfly. Then colour them in." },
};

/** A big frame for free drawing, sometimes with a dashed guide to start from. */
export function drawingSheet(paper: PaperSize, prompt: DrawingPrompt): SheetDoc {
  const copy = DRAWING_COPY[prompt];
  const doc = createDoc(paper, copy.title);
  const y = header(doc, copy.title, copy.instruction);
  const w = contentWidth(doc);
  const h = bottom(doc) - y - 8;
  doc.items.push({ type: "rect", x: MARGIN, y, w, h, radius: 14, stroke: INK.ruling, width: 1.5 });
  const guide = { stroke: INK.trace, width: 3, dash: [6, 7] };
  if (prompt === "face") {
    doc.items.push({ type: "circle", cx: doc.width / 2, cy: y + h / 2, r: Math.min(w, h) * 0.36, ...guide });
  } else if (prompt === "house") {
    const size = Math.min(w, h) * 0.62;
    shape(doc, "house", (doc.width - size) / 2, y + h - size - 30, size, guide);
  } else if (prompt === "garden") {
    doc.items.push({
      type: "line",
      x1: MARGIN + 16,
      y1: y + h * 0.78,
      x2: MARGIN + w - 16,
      y2: y + h * 0.78,
      ...guide,
    });
  }
  return doc;
}

// ───────── More counting ─────────

/** Two groups per row: circle the group with more. */
export function moreOrFewerSheet(paper: PaperSize, picture: ShapeName, pairs: [number, number][]): SheetDoc {
  const plural = SHAPES[picture].plural;
  const doc = createDoc(paper, `Which has more ${plural}?`);
  let y = header(doc, `Which has more ${plural}?`, "Count both groups. Circle the group that has more.");
  const step = (bottom(doc) - y) / pairs.length;
  const half = contentWidth(doc) / 2;
  const size = Math.min(40, (step - 34) / 2 - 8);
  for (const [a, b] of pairs) {
    for (const [i, count] of [a, b].entries()) {
      const x = MARGIN + i * half;
      doc.items.push({
        type: "rect",
        x: x + 6,
        y: y + 8,
        w: half - 12,
        h: step - 16,
        radius: 14,
        stroke: INK.ruling,
        width: 1.25,
      });
      pictureGroup(doc, picture, count, x + 22, y + step / 2, size, 5);
    }
    y += step;
  }
  return doc;
}

/** Deterministic pseudo-random numbers so a "shuffle" seed always gives the same sheet. */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Counting sheet maker: numbers within a range, chosen by seed, no repeats where possible. */
export function countingMakerSheet(paper: PaperSize, picture: ShapeName, max: 5 | 10 | 20, seed: number): SheetDoc {
  const rand = seeded(seed);
  const rows = max === 20 ? 4 : 5;
  const pool = Array.from({ length: max }, (_, i) => i + 1);
  const counts: number[] = [];
  while (counts.length < rows) {
    const i = Math.floor(rand() * pool.length);
    counts.push(pool.splice(i, 1)[0] ?? 1 + Math.floor(rand() * max));
  }
  const doc = countAndWriteSheet(paper, picture, counts);
  return doc;
}

// ───────── Name tracing ─────────

export type NameSheetOptions = {
  size: "small" | "medium" | "large";
  rows: number;
  letterCase: "as-typed" | "upper";
};

const NAME_CAP = { small: 34, medium: 48, large: 66 } as const;

/** Removes accents (Zoë → Zoe) and anything the stroke alphabet can't draw. */
export function cleanName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
}

/** The largest cap height that fits the name on one line. */
function fitCap(name: string, wanted: number, width: number) {
  const w = strokeTextWidth(name, wanted);
  return w > width - 24 ? Math.max(18, (wanted * (width - 24)) / w) : wanted;
}

export function nameTracingSheet(paper: PaperSize, rawName: string, options: NameSheetOptions): SheetDoc {
  let name = cleanName(rawName) || "Name";
  if (options.letterCase === "upper") name = name.toUpperCase();
  const doc = createDoc(paper, "Name tracing sheet");
  let y = header(
    doc,
    "Practise writing my name",
    "Start at the green dots. Trace the letters, then write your name on your own.",
  );
  marginLine(doc);
  const cap = fitCap(name, NAME_CAP[options.size], contentWidth(doc));
  const step = cap * 1.4 + Math.max(18, cap * 0.45);
  const fit = Math.floor((bottom(doc) - y - 10) / step);
  const rows = Math.max(1, Math.min(options.rows, fit));
  y += 10;
  for (let r = 0; r < rows; r++) {
    const isLast = r === rows - 1 && rows > 2;
    if (r === 0)
      practiceRow(doc, name, y, cap); // solid example, then dashed copies
    else if (isLast)
      practiceRow(doc, name, y, cap, { copies: 0 }); // empty lines to write alone
    else practiceRow(doc, name, y, cap, { model: false }); // all dashed
    y += step;
  }
  return doc;
}

/** How many rows of each size fit on a page (for the maker's "lines" picker). */
export function maxNameRows(paper: PaperSize, size: NameSheetOptions["size"]) {
  const cap = NAME_CAP[size];
  const step = cap * 1.4 + Math.max(18, cap * 0.45);
  return Math.floor((createDoc(paper, "").height - 48 - 152) / step);
}

/** A single ruled strip for the home page demo: the name solid, then dashed. Not a full page. */
export function nameStripDoc(rawName: string, width = 560): SheetDoc {
  const name = cleanName(rawName) || "Your name";
  const cap = fitCap(`${name}  ${name}`, 64, width - 30);
  const doc: SheetDoc = { paper: "A4", width, height: cap * 1.4 + 36, title: `Name tracing for ${name}`, items: [] };
  const y = 18;
  doc.items.push(
    { type: "line", x1: 14, y1: 0, x2: 14, y2: doc.height, stroke: INK.margin, width: 1.2 },
    { type: "line", x1: 0, y1: y, x2: width, y2: y, stroke: INK.ruling, width: 1 },
    { type: "line", x1: 0, y1: y + cap / 2, x2: width, y2: y + cap / 2, stroke: INK.ruling, width: 1, dash: [5, 4] },
    { type: "line", x1: 0, y1: y + cap, x2: width, y2: y + cap, stroke: INK.ruling, width: 1.25 },
  );
  const w = strokeText(doc, name, 28, y, cap, "model");
  strokeText(doc, name, 28 + w + cap * 0.7, y, cap, "trace");
  return doc;
}
