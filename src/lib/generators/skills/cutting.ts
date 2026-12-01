import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { patternPath } from "@/lib/sheets/templates";
import type { Pt } from "@/lib/sheets/geometry";
import { page, rng, shuffle, themeArt } from "../common";
import type { AgeGroup, Difficulty, Generator } from "../types";
import { CUT_SAFE, CUT_WIDTH, FOOT, SHAPE_PATHS, SAFETY_NOTE, artOutline, checkCuttingSheet, cutPath, drawArt, place, polyPath, safetyFooter, scissorsAtStart, type SkillShape } from "./kit";

/**
 * Scissor cutting skills, levels a → g. One activity per strip so a page can be cut apart;
 * thick dashed cut lines (≥ 2 mm), scissors at every start point, 15 mm clear of the edge,
 * and the safety note on every sheet.
 */
export const CUT_LEVELS = [
  { key: "a", slug: "fringe", name: "Snip the fringe", how: "Make short snips up to the line." },
  { key: "b", slug: "straight", name: "Long straight lines", how: "Cut along each straight line to the picture." },
  { key: "c", slug: "zigzag", name: "Zigzag lines", how: "Cut along the zigzags: turn the paper at each corner." },
  { key: "d", slug: "wavy", name: "Wavy lines", how: "Cut slowly along the waves, turning the paper as you go." },
  { key: "e", slug: "spiral", name: "Spirals", how: "Start outside and cut round and round to the middle." },
  { key: "f", slug: "shapes", name: "Cut out shapes", how: "Cut along the dashed line all the way round each shape." },
  { key: "g", slug: "pictures", name: "Cut out pictures", how: "Cut round each picture along the dashed line." },
] as const;
export type CutLevel = (typeof CUT_LEVELS)[number]["slug"];

/** Which levels suit which age group. */
export const CUT_AGES: Record<AgeGroup, CutLevel[]> = {
  "3-4": ["fringe", "straight", "zigzag"],
  "4-5": ["fringe", "straight", "zigzag", "wavy", "spiral", "shapes"],
  "5-6": ["wavy", "spiral", "shapes", "pictures"],
};
const DIFF: Record<AgeGroup, Difficulty> = { "3-4": "EASY", "4-5": "MEDIUM", "5-6": "HARD" };
const THEMES = ["animals", "fruits", "vehicles", "nature", "vegetables", "home"];
const STRIPS: Record<Difficulty, number> = { EASY: 3, MEDIUM: 4, HARD: 5 };

/** Light separators between strips (an adult cuts the strips apart first). */
function strips(doc: SheetDoc, top: number, n: number) {
  const bottom = FOOT(doc) - 10;
  const h = (bottom - top) / n;
  for (let i = 1; i < n; i++) doc.items.push({ type: "line", x1: CUT_SAFE - 20, y1: top + h * i, x2: doc.width - CUT_SAFE + 20, y2: top + h * i, stroke: INK.ruling, width: 1 });
  return { h, rows: Array.from({ length: n }, (_, i) => top + h * i) };
}

function spiralPath(cx: number, cy: number, r: number, turns: number) {
  const pts: Pt[] = [];
  const steps = Math.round(turns * 48);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const rr = r * (1 - t * 0.88);
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  return polyPath(pts, false);
}

/** Convex hull of points (anticlockwise). */
export function convexHull(points: Pt[]): Pt[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** A rounded "sticker" outline around a picture: convex hull pushed outwards. */
export function stickerPath(points: Pt[], pad: number) {
  const hull = convexHull(points);
  const cx = hull.reduce((s, p) => s + p[0], 0) / hull.length;
  const cy = hull.reduce((s, p) => s + p[1], 0) / hull.length;
  const out = hull.map(([x, y]) => {
    const dx = x - cx,
      dy = y - cy,
      l = Math.hypot(dx, dy) || 1;
    return [x + (dx / l) * pad, y + (dy / l) * pad] as Pt;
  });
  // Smooth corners with midpoint curves.
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${mid(out[out.length - 1]!, out[0]!).map((v) => v.toFixed(2)).join(" ")}`;
  for (let i = 0; i < out.length; i++) {
    const p = out[i]!,
      m = mid(p, out[(i + 1) % out.length]!);
    d += ` C${p[0].toFixed(2)} ${p[1].toFixed(2)} ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

export function drawCutting(doc: SheetDoc, top: number, level: CutLevel, difficulty: Difficulty, theme: string, seed: string) {
  const art = shuffle(themeArt(theme), rng(seed));
  const x0 = CUT_SAFE + 14;
  const x1 = doc.width - CUT_SAFE;
  const bottom = FOOT(doc) - 10;
  const big = difficulty === "EASY";

  if (level === "fringe" || level === "straight" || level === "zigzag" || level === "wavy") {
    const { h, rows } = strips(doc, top, STRIPS[difficulty]);
    rows.forEach((y, i) => {
      const icon = Math.min(52, h * 0.55);
      const a = art[i % art.length]!;
      if (level === "fringe") {
        drawArt(doc, a, x0 - 6, y + 8, icon);
        const gap = big ? 46 : difficulty === "MEDIUM" ? 38 : 32;
        const snipTop = y + h * 0.35;
        let first = true;
        for (let x = x0 + icon + 14; x <= x1 - 4; x += gap) {
          const d = `M${x.toFixed(1)} ${(y + h - 8).toFixed(1)} L${x.toFixed(1)} ${snipTop.toFixed(1)}`;
          cutPath(doc, d);
          if (first) scissorsAtStart(doc, d, 20);
          first = false;
        }
        doc.items.push({ type: "line", x1: x0 + icon + 6, y1: snipTop, x2: x1 + 4, y2: snipTop, stroke: INK.muted, width: 1, dash: [3, 3] });
      } else {
        const yMid = y + h / 2;
        drawArt(doc, a, x1 - icon, yMid - icon / 2, icon);
        const end = x1 - icon - 8;
        const amp = Math.min(h * 0.5, big ? 60 : 44);
        const d = patternPath(level === "wavy" ? "wave" : level === "zigzag" ? "zigzag" : "straight", x0 + 10, end, yMid, amp);
        cutPath(doc, d);
        scissorsAtStart(doc, d, 24);
      }
    });
    return;
  }

  if (level === "spiral") {
    const n = big ? 1 : difficulty === "MEDIUM" ? 2 : 2;
    const h = (bottom - top) / n;
    for (let i = 0; i < n; i++) {
      const r = Math.min(h * 0.42, (x1 - x0) / 2 - 10);
      const cx = (x0 + x1) / 2;
      const cy = top + h * i + h / 2;
      const d = spiralPath(cx, cy, r, difficulty === "HARD" ? 3.2 : 2.4);
      cutPath(doc, d);
      scissorsAtStart(doc, d, 24);
      const a = art[i % art.length]!;
      drawArt(doc, a, cx - r * 0.22, cy - r * 0.22, r * 0.44);
      if (i < n - 1) doc.items.push({ type: "line", x1: CUT_SAFE - 20, y1: top + h * (i + 1), x2: doc.width - CUT_SAFE + 20, y2: top + h * (i + 1), stroke: INK.ruling, width: 1 });
    }
    return;
  }

  if (level === "shapes") {
    const sets: Record<Difficulty, SkillShape[]> = { EASY: ["circle", "square"], MEDIUM: ["circle", "square", "triangle", "heart"], HARD: ["triangle", "star", "heart", "diamond", "oval", "hexagon"] };
    const shapes = shuffle(sets[difficulty], rng(seed + "s"));
    const cols = shapes.length <= 2 ? 1 : 2;
    const rowsN = Math.ceil(shapes.length / cols);
    const cw = (x1 - x0) / cols;
    const ch = (bottom - top) / rowsN;
    shapes.forEach((s, i) => {
      const size = Math.min(cw, ch) * 0.78;
      const x = x0 + (i % cols) * cw + (cw - size) / 2;
      const y = top + Math.floor(i / cols) * ch + (ch - size) / 2;
      const d = place(SHAPE_PATHS[s], x, y, size);
      cutPath(doc, d);
      scissorsAtStart(doc, d, 20);
    });
    return;
  }

  // pictures: library art with a thick "sticker" cut line round it
  const n = big ? 2 : 4;
  const cols = 2;
  const rowsN = Math.ceil(n / cols);
  const cw = (x1 - x0) / cols;
  const ch = (bottom - top) / rowsN;
  for (let i = 0; i < n; i++) {
    const a = art[i % art.length]!;
    const size = Math.min(cw, ch) * 0.62;
    const x = x0 + (i % cols) * cw + (cw - size) / 2;
    const y = top + Math.floor(i / cols) * ch + (ch - size) / 2;
    drawArt(doc, a, x, y, size, { width: Math.max(2.4, size * 0.035) });
    const outline = artOutline(a, x, y, size) ?? [[x, y], [x + size, y], [x + size, y + size], [x, y + size]];
    const d = stickerPath(outline, Math.max(14, size * 0.12));
    cutPath(doc, d);
    scissorsAtStart(doc, d, 20);
  }
}

export const cuttingGenerator: Generator = {
  section: "scissor-cutting",
  name: "Scissor cutting skills",
  description: "Cutting practice from first snips to cutting out pictures: thick dashed lines, a scissor at each start, safe margins.",
  category: "skills",
  subject: "art-motor",
  target: 78,
  combos: () =>
    (Object.keys(CUT_AGES) as AgeGroup[]).flatMap((ageGroup) =>
      CUT_AGES[ageGroup].flatMap((variant) => THEMES.map((theme) => ({ ageGroup, theme, difficulty: DIFF[ageGroup], variant }))),
    ),
  spec: ({ ageGroup, theme, difficulty, variant }) => {
    const level = CUT_LEVELS.find((l) => l.slug === variant)!;
    const title = `Scissor skills ${level.key.toUpperCase()}: ${level.name.toLowerCase()} (${theme})`;
    return {
      title,
      slug: `scissor-cutting-${level.key}-${variant}-${theme}-age-${ageGroup}`,
      description: `Level ${level.key.toUpperCase()} of the scissor skills path: ${level.how} Thick dashed lines with a scissor at the start. ${SAFETY_NOTE}`,
      tags: ["cutting", "scissor-skills", "fine-motor", variant, theme],
      skills: ["scissor-skills", "fine-motor"],
      grades: [ageGroup],
      build: (paper) =>
        page(paper, title, level.how, (doc, top) => {
          drawCutting(doc, top, variant as CutLevel, difficulty, theme, `${variant}${theme}${ageGroup}`);
          safetyFooter(doc);
        }),
    };
  },
  check: checkCuttingSheet,
};

export { CUT_WIDTH };
