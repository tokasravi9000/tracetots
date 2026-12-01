import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { layoutText } from "@/lib/sheets/glyphs";
import { flattenPath, type Pt } from "@/lib/sheets/geometry";
import { bottom, capitalize, page, rng, shuffle, themeArt } from "../common";
import type { AgeGroup, Difficulty, Generator } from "../types";
import { convexHull } from "./cutting";
import { CUT_SAFE, FOOT, SAFE, SAFETY_NOTE, SHAPE_PATHS, SHAPE_NAMES, artPoints, checkCuttingSheet, circlePath, cutPath, drawArt, outlineShape, place, pointsAlong, safetyFooter, scissorsAtStart, text, type SkillShape, MM } from "./kit";

const SHAPE_WORD: Record<SkillShape, string> = { circle: "circle", square: "square", triangle: "triangle", star: "star", heart: "heart", oval: "oval", rectangle: "rectangle", diamond: "diamond", hexagon: "hexagon", moon: "moon" };
const ART_THEMES = ["animals", "fruits", "vehicles", "nature", "vegetables", "home"];

/** Big glyph text (stroke alphabet) centred in a box: returns its path items' placement. */
function glyphPlacement(value: string, cx: number, cy: number, height: number, maxW: number) {
  const { glyphs, width } = layoutText(value);
  const scale = Math.min(height / 100, maxW / Math.max(width, 1));
  const x0 = cx - (width * scale) / 2;
  const y0 = cy - (100 * scale) / 2;
  return { glyphs, scale, x0, y0 };
}

// ───────── 3. Colour within the lines ─────────

const LINE_W: Record<Difficulty, number> = { EASY: 9, MEDIUM: 6, HARD: 4 };

function drawColourLines(doc: SheetDoc, top: number, difficulty: Difficulty, theme: string, seed: string) {
  const x0 = SAFE + 6,
    x1 = doc.width - SAFE - 6,
    y1 = bottom(doc);
  const w = LINE_W[difficulty];
  if (theme.startsWith("shape-")) {
    const shapes = theme.slice(6).split("+") as SkillShape[];
    const cols = shapes.length === 1 ? 1 : 2;
    const rows = Math.ceil(shapes.length / cols);
    const cw = (x1 - x0) / cols,
      ch = (y1 - top) / rows;
    shapes.forEach((s, i) => {
      const size = Math.min(cw, ch) * 0.86;
      outlineShape(doc, s, x0 + (i % cols) * cw + (cw - size) / 2, top + Math.floor(i / cols) * ch + (ch - size) / 2, size, { width: w });
    });
    return;
  }
  const n = difficulty === "MEDIUM" ? 2 : 6;
  const art = shuffle(themeArt(theme), rng(seed)).slice(0, n);
  const cols = n === 2 ? 1 : 2,
    rows = Math.ceil(n / cols);
  const cw = (x1 - x0) / cols,
    ch = (y1 - top) / rows;
  art.forEach((a, i) => {
    const size = Math.min(cw, ch) * (difficulty === "MEDIUM" ? 0.9 : 0.82);
    drawArt(doc, a, x0 + (i % cols) * cw + (cw - size) / 2, top + Math.floor(i / cols) * ch + (ch - size) / 2, size, { width: w, noDetails: false });
  });
}

const COLOUR_VARIANTS: { theme: string; difficulty: Difficulty; ages: AgeGroup[] }[] = [
  ...SHAPE_NAMES.map((s) => ({ theme: `shape-${s}`, difficulty: "EASY" as const, ages: ["3-4"] as AgeGroup[] })),
  ...[["circle", "square", "triangle", "heart"], ["star", "oval", "diamond", "moon"]].map((s) => ({ theme: `shape-${s.join("+")}`, difficulty: "MEDIUM" as const, ages: ["3-4", "4-5"] as AgeGroup[] })),
  ...ART_THEMES.map((t) => ({ theme: t, difficulty: "MEDIUM" as const, ages: ["3-4", "4-5"] as AgeGroup[] })),
  ...ART_THEMES.map((t) => ({ theme: t, difficulty: "HARD" as const, ages: ["4-5", "5-6"] as AgeGroup[] })),
];

export const colourLinesGenerator: Generator = {
  section: "colour-within-lines",
  name: "Colour within the lines",
  description: "Big simple shapes with thick borders to colour inside. Borders get thinner and pictures smaller level by level.",
  category: "skills",
  subject: "art-motor",
  target: 42,
  combos: () => COLOUR_VARIANTS.flatMap((v) => v.ages.map((ageGroup) => ({ ageGroup, theme: v.theme, difficulty: v.difficulty, variant: `level-${v.difficulty.toLowerCase()}` }))),
  spec: ({ ageGroup, theme, difficulty }) => {
    const level = difficulty === "EASY" ? 1 : difficulty === "MEDIUM" ? 2 : 3;
    const subject = theme.startsWith("shape-") ? theme.slice(6).split("+").map((s) => SHAPE_WORD[s as SkillShape]).join(", ") : theme;
    const title = `Colour within the lines ${level}: ${subject}`;
    return {
      title,
      slug: `colour-within-lines-${level}-${theme.replace(/\+/g, "-")}-age-${ageGroup}`,
      description: `Level ${level}: ${difficulty === "EASY" ? "one big shape with a very thick border" : difficulty === "MEDIUM" ? "big pictures with thick borders" : "smaller pictures with thinner borders"}. Try to keep the colour inside the lines.`,
      tags: ["colouring", "colour-within-lines", "fine-motor", theme.startsWith("shape-") ? "shapes" : theme],
      skills: ["colouring-in", "fine-motor", "pencil-control"],
      grades: [ageGroup],
      build: (paper) => page(paper, title, "Colour each picture. Try to stay inside the thick lines.", (doc, top) => drawColourLines(doc, top, difficulty, theme, `${theme}${difficulty}${ageGroup}`)),
    };
  },
};

// ───────── 4. Dot marker / do-a-dot ─────────

const DOT_D: Record<Difficulty, number> = { EASY: 19 * MM, MEDIUM: 16 * MM, HARD: 13 * MM };

function dotCircles(doc: SheetDoc, pts: Pt[], d: number) {
  for (const [x, y] of pts) doc.items.push({ type: "circle", cx: x, cy: y, r: d / 2, stroke: INK.outline, width: 1.8 });
}

/** Removes points closer than `min` to an earlier point (where strokes meet). */
const spread = (pts: Pt[], min: number) => pts.filter((p, i) => pts.slice(0, i).every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= min));

function drawDotMarker(doc: SheetDoc, top: number, variant: string, theme: string, difficulty: Difficulty) {
  const d = DOT_D[difficulty];
  const cx = doc.width / 2;
  const areaTop = top + 10,
    areaBottom = bottom(doc) - 40;
  const cy = (areaTop + areaBottom) / 2;
  const h = areaBottom - areaTop;
  if (variant === "letters" || variant === "numbers") {
    const { glyphs, scale, x0, y0 } = glyphPlacement(theme, cx, cy, h * 0.8, doc.width - 2 * SAFE - 40);
    let pts: Pt[] = [];
    for (const g of glyphs) {
      doc.items.push({ type: "path", d: g.glyph.d, x: x0 + g.x * scale, y: y0, scale, stroke: "#C9D1DC", width: d * 0.9 });
      for (const l of flattenPath(g.glyph.d)) pts.push(...pointsAlong(l.points.map(([px, py]) => [x0 + (g.x + px) * scale, y0 + py * scale] as Pt), d * 1.12, l.closed));
    }
    pts = spread(pts, d * 0.95);
    dotCircles(doc, pts, d);
    text(doc, variant === "letters" ? `${theme} is for…` : `Dot the ${theme} and say the number out loud!`, cx, bottom(doc) - 6, 18, { bold: true, align: "center" });
    return;
  }
  if (variant === "shapes") {
    const size = Math.min(h, doc.width - 2 * SAFE - 60) * 0.85;
    const dd = place(SHAPE_PATHS[theme as SkillShape], cx - size / 2, cy - size / 2, size);
    doc.items.push({ type: "path", d: dd, x: 0, y: 0, scale: 1, stroke: "#C9D1DC", width: 3 });
    const pts = spread(flattenPath(dd).flatMap((l) => pointsAlong(l.points, d * 1.15, l.closed)), d * 0.95);
    dotCircles(doc, pts, d);
    text(doc, `A ${SHAPE_WORD[theme as SkillShape]}`, cx, bottom(doc) - 6, 18, { bold: true, align: "center" });
    return;
  }
  // animals: outline of the picture with dots round it, picture inside to colour
  const art = themeArt("animals").find((a) => a.name === theme) ?? themeArt("animals")[0]!;
  const size = Math.min(h, doc.width - 2 * SAFE - 60) * 0.8;
  drawArt(doc, art, cx - size / 2, cy - size / 2, size, { width: 2.4 });
  // Dots go round the WHOLE animal (hull of every part), a little outside the lines.
  const hull = convexHull(artPoints(art, cx - size / 2, cy - size / 2, size));
  const hx = hull.reduce((s, p) => s + p[0], 0) / hull.length,
    hy = hull.reduce((s, p) => s + p[1], 0) / hull.length;
  const ring = hull.map(([px, py]) => {
    const l = Math.hypot(px - hx, py - hy) || 1;
    return [px + ((px - hx) / l) * d * 0.7, py + ((py - hy) / l) * d * 0.7] as Pt;
  });
  dotCircles(doc, spread(pointsAlong(ring, d * 1.15), d * 0.95), d * 0.8);
  text(doc, `Dot round the ${art.word}, then colour it.`, cx, bottom(doc) - 6, 16, { bold: true, align: "center" });
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const DOT_ANIMALS = ["cat", "dog", "fish", "bird", "elephant", "duck", "butterfly", "turtle"];

export const dotMarkerGenerator: Generator = {
  section: "dot-marker",
  name: "Dot marker pages",
  description: "Do-a-dot pages: big circles to stamp with a dot marker (or a finger and paint) on letters, numbers, shapes and animals.",
  category: "skills",
  subject: "art-motor",
  target: 54,
  combos: () => [
    ...LETTERS.map((l) => ({ ageGroup: "3-4" as const, theme: l, difficulty: "EASY" as const, variant: "letters" })),
    ...Array.from({ length: 10 }, (_, i) => ({ ageGroup: "3-4" as const, theme: String(i + 1), difficulty: "EASY" as const, variant: "numbers" })),
    ...SHAPE_NAMES.filter((s) => s !== "moon").map((s) => ({ ageGroup: "3-4" as const, theme: s, difficulty: "EASY" as const, variant: "shapes" })),
    ...DOT_ANIMALS.map((a) => ({ ageGroup: "3-4" as const, theme: a, difficulty: "MEDIUM" as const, variant: "animals" })),
  ],
  spec: ({ ageGroup, theme, difficulty, variant }) => {
    const what = variant === "letters" ? `letter ${theme}` : variant === "numbers" ? `number ${theme}` : variant === "shapes" ? `a ${SHAPE_WORD[theme as SkillShape]}` : `a ${theme}`;
    const title = `Dot marker: ${what}`;
    return {
      title,
      slug: `dot-marker-${variant}-${theme.toLowerCase()}-age-${ageGroup}`,
      description: `Stamp a dot in every big circle to make ${what}. Use dot markers, bingo daubers, stickers or a fingertip and paint.`,
      tags: ["dot-marker", "do-a-dot", "fine-motor", variant],
      skills: ["fine-motor", "hand-strength", variant === "letters" ? "letter-recognition" : variant === "numbers" ? "number-recognition" : "shapes"],
      grades: [ageGroup],
      build: (paper) => page(paper, title, "Stamp one dot in each circle.", (doc, top) => drawDotMarker(doc, top, variant, theme, difficulty)),
    };
  },
};

// ───────── 5. Playdough mats ─────────

/** Thick "bubble" outline: a fat dark stroke with a fat white stroke on top. */
function fatOutline(doc: SheetDoc, d: string, x: number, y: number, scale: number, fat: number) {
  doc.items.push({ type: "path", d, x, y, scale, stroke: INK.outline, width: fat + 5 });
  doc.items.push({ type: "path", d, x, y, scale, stroke: "#FFFFFF", width: fat });
}

function drawPlaydough(doc: SheetDoc, top: number, variant: string, theme: string) {
  const cx = doc.width / 2;
  const areaBottom = bottom(doc) - (variant === "numbers" || variant === "balls" ? 120 : 30);
  const h = areaBottom - top;
  if (variant === "letters" || variant === "numbers") {
    const { glyphs, scale, x0, y0 } = glyphPlacement(theme, cx, top + h / 2, h * 0.78, doc.width - 2 * SAFE - 120);
    for (const g of glyphs) fatOutline(doc, g.glyph.d, x0 + g.x * scale, y0, scale, Math.min(70, 34 * (scale * 2)));
  } else if (variant === "shapes") {
    const size = Math.min(h, doc.width - 2 * SAFE - 80) * 0.82;
    fatOutline(doc, place(SHAPE_PATHS[theme as SkillShape], cx - size / 2, top + (h - size) / 2, size), 0, 0, 1, 42);
  }
  if (variant === "numbers" || variant === "balls") {
    const n = Number(theme) || 5;
    const r = Math.min(26, (doc.width - 2 * SAFE - 40) / (Math.min(n, 5) * 2.6));
    const rows = Math.ceil(n / 5);
    const y = variant === "balls" ? top + 80 : areaBottom + 30;
    for (let i = 0; i < n; i++) {
      const perRow = Math.min(5, n - Math.floor(i / 5) * 5);
      const xx = cx + ((i % 5) - (perRow - 1) / 2) * r * 2.6;
      doc.items.push({ type: "path", d: circlePath(xx, y + Math.floor(i / 5) * r * 2.6 + r, r), x: 0, y: 0, scale: 1, stroke: INK.outline, width: 2.4, dash: [5, 4] });
    }
    if (variant === "balls") {
      text(doc, `Roll ${n} little balls and put one in each circle.`, cx, y + rows * r * 2.6 + 40, 18, { bold: true, align: "center" });
      text(doc, "Then squash them flat with your thumb!", cx, y + rows * r * 2.6 + 66, 15, { align: "center", color: INK.muted });
    }
  }
}

export const playdoughGenerator: Generator = {
  section: "playdough-mats",
  name: "Playdough mats",
  description: "Mats to slide into a plastic sleeve: roll playdough snakes onto big letters, numbers and shapes, and roll little balls to count.",
  category: "skills",
  subject: "art-motor",
  target: 44,
  combos: () => [
    ...LETTERS.map((l) => ({ ageGroup: "3-4" as const, theme: l, difficulty: "EASY" as const, variant: "letters" })),
    ...Array.from({ length: 10 }, (_, i) => ({ ageGroup: "3-4" as const, theme: String(i + 1), difficulty: "EASY" as const, variant: "numbers" })),
    ...(["circle", "square", "triangle", "star", "heart", "oval"] as SkillShape[]).map((s) => ({ ageGroup: "3-4" as const, theme: s, difficulty: "EASY" as const, variant: "shapes" })),
    ...["3", "5"].map((n) => ({ ageGroup: "3-4" as const, theme: n, difficulty: "EASY" as const, variant: "balls" })),
  ],
  spec: ({ ageGroup, theme, variant }) => {
    const title = variant === "balls" ? `Playdough mat: make ${theme} balls` : variant === "numbers" ? `Playdough mat: number ${theme}` : variant === "letters" ? `Playdough mat: letter ${theme}` : `Playdough mat: ${SHAPE_WORD[theme as SkillShape]}`;
    const how = variant === "balls" ? "Roll the balls and put one in each circle." : variant === "numbers" ? `Roll a snake to make ${theme}, then roll ${theme} balls.` : "Roll playdough snakes and lay them on the shape.";
    return {
      title,
      slug: `playdough-mat-${variant}-${theme.toLowerCase()}-age-${ageGroup}`,
      description: `${how} Tip: slide the page into a plastic sleeve so it can be used again and again.`,
      tags: ["playdough", "fine-motor", variant],
      skills: ["fine-motor", "hand-strength", variant === "letters" ? "letter-formation" : variant === "shapes" ? "shapes" : "counting"],
      grades: [ageGroup],
      build: (paper) => page(paper, title, how, (doc, top) => drawPlaydough(doc, top, variant, theme)),
    };
  },
};

// ───────── 6. Lacing cards ─────────

export const LACING_NOTE = "An adult punches the holes and helps with lacing.";

function drawLacing(doc: SheetDoc, top: number, variant: string, theme: string, difficulty: Difficulty) {
  const cx = doc.width / 2;
  const areaBottom = FOOT(doc) - 34;
  const h = areaBottom - top;
  const size = Math.min(h, doc.width - 2 * CUT_SAFE - 40) * 0.9;
  const x = cx - size / 2,
    y = top + (h - size) / 2;
  let outline: Pt[] | null;
  if (variant === "shapes") {
    const d = place(SHAPE_PATHS[theme as SkillShape], x, y, size);
    outline = flattenPath(d)[0]!.points;
    doc.items.push({ type: "path", d, x: 0, y: 0, scale: 1, stroke: INK.outline, width: 3 });
  } else {
    const art = [...themeArt("animals"), ...themeArt("fruits")].find((a) => a.name === theme)!;
    const s2 = size * 0.82;
    drawArt(doc, art, x + (size - s2) / 2, y + (size - s2) / 2, s2, { width: 3 });
    // The card is the shape round the WHOLE picture (never cut through a trunk or a tail).
    outline = convexHull(artPoints(art, x + (size - s2) / 2, y + (size - s2) / 2, s2));
  }
  if (!outline) return;
  // Cut line just outside the outline; holes just inside.
  const cxm = outline.reduce((s, p) => s + p[0], 0) / outline.length;
  const cym = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const push = (p: Pt, by: number): Pt => {
    const dx = p[0] - cxm,
      dy = p[1] - cym,
      l = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / l) * by, p[1] + (dy / l) * by];
  };
  const cut = pointsAlong(outline, 6).map((p) => push(p, 16));
  const cutD = `M${cut.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L")} Z`;
  cutPath(doc, cutD);
  scissorsAtStart(doc, cutD, 20);
  const spacing = difficulty === "HARD" ? 13 * MM : 17 * MM;
  for (const p of pointsAlong(outline, spacing).map((q) => push(q, -14))) {
    doc.items.push({ type: "circle", cx: p[0], cy: p[1], r: 7, stroke: INK.outline, width: 2, fill: "#FFFFFF" });
    doc.items.push({ type: "circle", cx: p[0], cy: p[1], r: 1.6, fill: INK.outline });
  }
  text(doc, LACING_NOTE, cx, FOOT(doc) - 14, 12, { align: "center", color: INK.muted });
}

const LACING_ART = ["cat", "fish", "turtle", "butterfly", "elephant", "bird", "apple", "pear", "strawberry", "banana", "orange", "grapes"];

export const lacingGenerator: Generator = {
  section: "lacing-cards",
  name: "Lacing cards",
  description: "Printable lacing cards: cut out the card, an adult punches the holes, then lace with a shoelace or wool.",
  category: "skills",
  subject: "art-motor",
  target: 30,
  prepare: async () => {},
  combos: () => [
    ...(["heart", "star", "circle", "square", "triangle", "diamond"] as SkillShape[]).map((s) => ({ ageGroup: "4-5" as const, theme: s, difficulty: "MEDIUM" as const, variant: "shapes" })),
    ...LACING_ART.map((a) => ({ ageGroup: "4-5" as const, theme: a, difficulty: "MEDIUM" as const, variant: "pictures" })),
    ...LACING_ART.map((a) => ({ ageGroup: "5-6" as const, theme: a, difficulty: "HARD" as const, variant: "pictures" })),
  ],
  spec: ({ ageGroup, theme, difficulty, variant }) => {
    const word = variant === "shapes" ? SHAPE_WORD[theme as SkillShape] : theme;
    const title = `Lacing card: ${word}${difficulty === "HARD" ? " (more holes)" : ""}`;
    return {
      title,
      slug: `lacing-card-${variant}-${theme}-age-${ageGroup}`,
      description: `Cut out the ${word}, glue it to card, punch the holes and lace round the edge. ${LACING_NOTE} ${SAFETY_NOTE}`,
      tags: ["lacing", "fine-motor", "threading", variant],
      skills: ["fine-motor", "scissor-skills"],
      grades: [ageGroup],
      build: (paper) =>
        page(paper, title, `Print on card if you can. Cut it out, then lace in and out of the holes.`, (doc, top) => {
          drawLacing(doc, top, variant, theme, difficulty);
          safetyFooter(doc);
        }),
    };
  },
  check: checkCuttingSheet,
};

export { capitalize, SHAPE_WORD };
