import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { loadArt } from "@/lib/art/library";
import { page, rng, shuffle, themeArt } from "../common";
import type { AgeGroup, Generator } from "../types";
import { CUT_SAFE, FOOT, SAFETY_NOTE, checkCuttingSheet, cutPath, drawArt, drawArtColoured, place, polyPath, safetyFooter, scissorsAtStart, text } from "./kit";

// ───────── 7. Paper folding (fan, cup, house) ─────────

const FOLD = "#E8807A";
type Step = { caption: string; draw: string; folds?: string; arrow?: string };

/** Curved arrow from a to b (in the 100 box), with a head at b. */
function arrow(ax: number, ay: number, bx: number, by: number, bend = -18) {
  const mx = (ax + bx) / 2 + bend * ((by - ay) / Math.hypot(bx - ax, by - ay) || 0);
  const my = (ay + by) / 2 - bend * ((bx - ax) / Math.hypot(bx - ax, by - ay) || 0);
  const ang = Math.atan2(by - my, bx - mx);
  const h1 = [bx - 7 * Math.cos(ang - 0.5), by - 7 * Math.sin(ang - 0.5)];
  const h2 = [bx - 7 * Math.cos(ang + 0.5), by - 7 * Math.sin(ang + 0.5)];
  return `M${ax} ${ay} C${mx} ${my} ${mx} ${my} ${bx} ${by} M${h1[0]!.toFixed(1)} ${h1[1]!.toFixed(1)} L${bx} ${by} L${h2[0]!.toFixed(1)} ${h2[1]!.toFixed(1)}`;
}

export const FOLD_MODELS: Record<string, { title: string; paper: "square" | "strip"; steps: Step[] }> = {
  fan: {
    title: "a paper fan",
    paper: "strip",
    steps: [
      { caption: "Take a long strip of paper.", draw: polyPath([[10, 30], [90, 30], [90, 70], [10, 70]]), folds: "M23 30 L23 70 M36 30 L36 70 M49 30 L49 70 M62 30 L62 70 M75 30 L75 70" },
      { caption: "Fold the end over.", draw: polyPath([[23, 30], [90, 30], [90, 70], [23, 70]]) + " " + polyPath([[10, 30], [23, 30], [23, 70], [10, 70]]), arrow: arrow(12, 26, 30, 26) },
      { caption: "Turn it over and fold back. Keep going!", draw: "M10 60 L22 40 L34 60 L46 40 L58 60 L70 40 L82 60" },
      { caption: "Squeeze one end: a fan!", draw: "M50 90 L14 22 M50 90 L28 16 M50 90 L42 12 M50 90 L58 12 M50 90 L72 16 M50 90 L86 22 M14 22 C30 10 70 10 86 22 M44 90 L56 90 L56 96 L44 96 Z" },
    ],
  },
  cup: {
    title: "a paper cup",
    paper: "square",
    steps: [
      { caption: "Start with a square.", draw: polyPath([[15, 15], [85, 15], [85, 85], [15, 85]]), folds: "M15 15 L85 85" },
      { caption: "Fold it into a triangle.", draw: polyPath([[15, 30], [85, 30], [50, 85]]), arrow: arrow(80, 80, 82, 36, 22) },
      { caption: "Fold one corner across.", draw: polyPath([[15, 30], [85, 30], [50, 85]]) + " M15 30 L72 52", arrow: arrow(18, 34, 66, 52, 16) },
      { caption: "Fold the other corner across.", draw: polyPath([[30, 30], [70, 30], [70, 52], [50, 85], [30, 52]]) + " M30 52 L70 46", arrow: arrow(82, 36, 34, 48, 16) },
      { caption: "Fold the top flaps down: a cup!", draw: polyPath([[30, 40], [70, 40], [70, 52], [50, 85], [30, 52]]) + " M30 40 L50 22 L70 40" },
    ],
  },
  house: {
    title: "a paper house",
    paper: "square",
    steps: [
      { caption: "Fold a square in half.", draw: polyPath([[15, 15], [85, 15], [85, 85], [15, 85]]), folds: "M15 50 L85 50", arrow: arrow(50, 82, 50, 22, 24) },
      { caption: "Fold in half again, then open.", draw: polyPath([[15, 35], [85, 35], [85, 70], [15, 70]]), folds: "M50 35 L50 70" },
      { caption: "Fold both sides to the middle.", draw: polyPath([[32, 35], [68, 35], [68, 70], [32, 70]]) + " M50 35 L50 70", arrow: arrow(18, 52, 40, 52, -10) },
      { caption: "Open the top corners to make a roof.", draw: polyPath([[18, 50], [32, 30], [68, 30], [82, 50], [82, 80], [18, 80]]) + " M50 30 L50 80" },
      { caption: "Draw a door and windows!", draw: polyPath([[18, 50], [32, 30], [68, 30], [82, 50], [82, 80], [18, 80]]) + " M44 80 L44 62 L56 62 L56 80 M26 56 L36 56 L36 66 L26 66 Z M64 56 L74 56 L74 66 L64 66 Z" },
    ],
  },
};

function drawFoldSteps(doc: SheetDoc, top: number, model: string) {
  const m = FOLD_MODELS[model]!;
  const x0 = CUT_SAFE - 10,
    x1 = doc.width - CUT_SAFE + 10;
  const n = m.steps.length;
  const cols = 2;
  const rows = Math.ceil(n / cols);
  const cw = (x1 - x0) / cols;
  const ch = (FOOT(doc) - 20 - top) / rows;
  m.steps.forEach((s, i) => {
    const x = x0 + (i % cols) * cw;
    const y = top + Math.floor(i / cols) * ch;
    doc.items.push({ type: "rect", x: x + 4, y: y + 4, w: cw - 8, h: ch - 8, radius: 10, stroke: INK.ruling, width: 1 });
    doc.items.push({ type: "circle", cx: x + 24, cy: y + 24, r: 13, fill: INK.text });
    text(doc, String(i + 1), x + 24, y + 29.5, 15, { bold: true, align: "center", color: "#FFFFFF" });
    const size = Math.min(cw - 40, ch - 56);
    const px = x + (cw - size) / 2,
      py = y + 18;
    doc.items.push({ type: "path", d: place(s.draw, px, py, size), x: 0, y: 0, scale: 1, stroke: INK.outline, width: 2.6, fill: "#FFFFFF" });
    if (s.folds) doc.items.push({ type: "path", d: place(s.folds, px, py, size), x: 0, y: 0, scale: 1, stroke: FOLD, width: 2, dash: [5, 4] });
    if (s.arrow) doc.items.push({ type: "path", d: place(s.arrow, px, py, size), x: 0, y: 0, scale: 1, stroke: "#1E88E5", width: 2.4 });
    text(doc, s.caption, x + cw / 2, y + ch - 18, 12.5, { align: "center" });
  });
  text(doc, "Red dashes = fold here. Blue arrow = which way to fold.", doc.width / 2, FOOT(doc) - 2, 11, { align: "center", color: INK.muted });
}

/** Practice paper: cut out the square/strip, fold along the marked lines. */
function drawFoldPaper(doc: SheetDoc, top: number, model: string, decorated: boolean, seed: string) {
  const m = FOLD_MODELS[model]!;
  const x0 = CUT_SAFE + 6,
    x1 = doc.width - CUT_SAFE - 6;
  const availH = FOOT(doc) - 30 - top;
  const w = x1 - x0;
  const h = m.paper === "strip" ? Math.min(availH, w * 0.42) : Math.min(availH, w);
  const x = x0 + (w - (m.paper === "strip" ? w : h)) / 2;
  const width = m.paper === "strip" ? w : h;
  const y = top + (availH - h) / 2;
  if (decorated) {
    const art = shuffle(themeArt("nature"), rng(seed)).slice(0, 4);
    const step = Math.min(width, h) / 4;
    for (let r = 0; r < Math.floor(h / step); r++) for (let c = 0; c < Math.floor(width / step); c++) drawArt(doc, art[(r + c) % art.length]!, x + c * step + step * 0.2, y + r * step + step * 0.2, step * 0.6, { width: 1.2, stroke: "#B7C0CC" });
  }
  const outline = polyPath([[x, y], [x + width, y], [x + width, y + h], [x, y + h]]);
  cutPath(doc, outline);
  scissorsAtStart(doc, outline, 20);
  const folds =
    model === "fan"
      ? Array.from({ length: 5 }, (_, i) => `M${(x + (width * (i + 1)) / 6).toFixed(1)} ${y} L${(x + (width * (i + 1)) / 6).toFixed(1)} ${y + h}`).join(" ")
      : model === "cup"
        ? `M${x} ${y} L${x + width} ${y + h}`
        : `M${x} ${y + h / 2} L${x + width} ${y + h / 2}`;
  doc.items.push({ type: "path", d: folds, x: 0, y: 0, scale: 1, stroke: FOLD, width: 2, dash: [5, 4] });
  text(doc, `Cut out the ${m.paper}, then follow the steps to make ${m.title}.`, doc.width / 2, FOOT(doc) - 14, 12.5, { align: "center" });
}

export const foldingGenerator: Generator = {
  section: "paper-folding",
  name: "Paper folding",
  description: "Very simple folds with step pictures: a fan, a cup and a house. Plus paper to cut out and fold.",
  category: "skills",
  subject: "art-motor",
  target: 9,
  combos: () => Object.keys(FOLD_MODELS).flatMap((model) => ["steps", "paper-plain", "paper-pattern"].map((variant) => ({ ageGroup: "5-6" as AgeGroup, theme: model, difficulty: "MEDIUM" as const, variant }))),
  spec: ({ ageGroup, theme, variant }) => {
    const m = FOLD_MODELS[theme]!;
    const isSteps = variant.startsWith("steps");
    const title = isSteps ? `Paper folding: how to make ${m.title}` : `Paper folding: ${m.paper} to fold into ${m.title}${variant === "paper-pattern" ? " (patterned)" : ""}`;
    return {
      title,
      slug: `paper-folding-${theme}-${variant}-age-${ageGroup}`,
      description: isSteps ? `Step pictures for folding ${m.title}: one simple fold at a time.` : `A ${m.paper} of paper to cut out and fold into ${m.title}. ${SAFETY_NOTE}`,
      tags: ["paper-folding", "fine-motor", theme],
      skills: ["fine-motor", "sequencing"],
      grades: [ageGroup],
      build: (paper) =>
        page(paper, title, isSteps ? "Fold one step at a time. An adult can show each fold first." : "Cut along the dashed line, then fold.", (doc, top) => {
          if (isSteps) {
            drawFoldSteps(doc, top, theme);
          } else {
            drawFoldPaper(doc, top, theme, variant === "paper-pattern", `${theme}${variant}`);
            safetyFooter(doc);
          }
        }),
    };
  },
  // Only the cut-out papers have cut lines; step pages are checked for layout by the renderer.
  check: (doc) => (doc.items.some((i) => i.type === "path" && i.dash && i.stroke === "#1D2939") ? checkCuttingSheet(doc) : []),
};

// ───────── 8. Cut-apart picture puzzles ─────────

const PUZZLE_ART = ["animals/cat", "animals/elephant", "animals/lion", "animals/turtle", "animals/owl", "animals/fish", "fruits/apple", "fruits/strawberry", "fruits/pineapple", "vehicles/train", "vehicles/rocket", "vehicles/bus", "nature/sun", "nature/tree", "home/house"];
const GRIDS: Record<number, [number, number]> = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };

function drawPuzzle(doc: SheetDoc, top: number, artId: string, pieces: number) {
  const art = loadArt().find((a) => a.id === artId)!;
  const [cols, rows] = GRIDS[pieces]!;
  const x0 = CUT_SAFE + 4,
    x1 = doc.width - CUT_SAFE - 4;
  const availH = FOOT(doc) - 24 - top;
  const size = Math.min(x1 - x0, availH);
  const x = x0 + (x1 - x0 - size) / 2,
    y = top + (availH - size) / 2;
  doc.items.push({ type: "rect", x, y, w: size, h: size, fill: "#FFF8E1" });
  drawArtColoured(doc, art, x + size * 0.06, y + size * 0.06, size * 0.88);
  const frame = polyPath([[x, y], [x + size, y], [x + size, y + size], [x, y + size]]);
  cutPath(doc, frame);
  scissorsAtStart(doc, frame, 20);
  for (let c = 1; c < cols; c++) cutPath(doc, `M${(x + (size * c) / cols).toFixed(1)} ${y} L${(x + (size * c) / cols).toFixed(1)} ${y + size}`);
  for (let r = 1; r < rows; r++) cutPath(doc, `M${x} ${(y + (size * r) / rows).toFixed(1)} L${x + size} ${(y + (size * r) / rows).toFixed(1)}`);
  // Small numbers in the corners help put it back together.
  for (let i = 0; i < pieces; i++) text(doc, String(i + 1), x + ((i % cols) * size) / cols + 12, y + (Math.floor(i / cols) * size) / rows + 20, 11, { color: INK.muted });
}

export const puzzlesGenerator: Generator = {
  section: "cut-apart-puzzles",
  name: "Cut-apart puzzles",
  description: "Print in colour, cut along the dashed lines and put the picture back together: 4, 6 or 9 pieces.",
  category: "skills",
  subject: "art-motor",
  target: 45,
  combos: () =>
    PUZZLE_ART.flatMap((id) =>
      [4, 6, 9].map((n) => ({ ageGroup: (n === 9 ? "5-6" : "4-5") as AgeGroup, theme: id, difficulty: n === 4 ? ("EASY" as const) : n === 6 ? ("MEDIUM" as const) : ("HARD" as const), variant: `${n}-pieces` })),
    ),
  spec: ({ ageGroup, theme, variant }) => {
    const n = parseInt(variant, 10);
    const word = theme.split("/")[1]!;
    const title = `${n}-piece puzzle: ${word}`;
    return {
      title,
      slug: `puzzle-${word}-${n}-pieces-age-${ageGroup}`,
      description: `A ${n}-piece cut-apart picture puzzle. Print in colour (on card if you can), cut along the dashed lines, mix up the pieces and build the ${word} again. ${SAFETY_NOTE}`,
      tags: ["puzzle", "cutting", "fine-motor", `${n}-pieces`, theme.split("/")[0]!],
      skills: ["problem-solving", "scissor-skills", "fine-motor"],
      grades: [ageGroup],
      build: (paper) =>
        page(paper, title, "Cut along the dashed lines, mix the pieces, then put the picture back together.", (doc, top) => {
          drawPuzzle(doc, top, theme, n);
          safetyFooter(doc);
        }),
    };
  },
  check: checkCuttingSheet,
};
