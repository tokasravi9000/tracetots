import "server-only";
import { patternPath, type Pattern } from "@/lib/sheets/templates";
import { MARGIN } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import type { Art } from "@/lib/art/library";
import type { SheetDoc } from "@/lib/sheets/doc";
import { strokeStarts } from "@/lib/sheets/geometry";
import { DIFFICULTY_LABEL, INK, bottom, makeGenerate, page, rng, shuffle, themeArt } from "./common";
import { startDot } from "./layout";
import type { Difficulty, Generator } from "./types";

export const TYPES: { kind: Pattern; name: string; instruction: string }[] = [
  { kind: "straight", name: "Straight lines", instruction: "Trace each line from left to right." },
  { kind: "slanting", name: "Slanting lines", instruction: "Trace each slanting line from the bottom to the top." },
  { kind: "zigzag", name: "Zigzag lines", instruction: "Trace the zigzags: up, down, up, down." },
  { kind: "wave", name: "Wavy lines", instruction: "Trace the waves slowly from left to right." },
  { kind: "humps", name: "Curves", instruction: "Trace the curves: over and down, over and down." },
  { kind: "loops", name: "Loops", instruction: "Trace the loops without lifting your pencil." },
];
const THEMES = ["animals", "vehicles", "fruits", "nature"];
export const LEVEL: Record<Difficulty, { rows: number; amp: number; width: number }> = {
  EASY: { rows: 4, amp: 62, width: 3.4 },
  MEDIUM: { rows: 6, amp: 46, width: 2.8 },
  HARD: { rows: 8, amp: 32, width: 2.3 },
};

export const generator: Generator = {
  section: "pre-writing",
  name: "Pre-writing lines",
  description: "Lines, zigzags, waves and loops to trace: the pencil control that comes before letters.",
  category: "tracing",
  subject: "art-motor",
  target: 72,
  combos: () =>
    TYPES.flatMap((t) =>
      (["EASY", "MEDIUM", "HARD"] as Difficulty[]).flatMap((difficulty) =>
        THEMES.map((theme) => ({
          ageGroup: difficulty === "EASY" ? ("3-4" as const) : ("4-5" as const),
          theme,
          difficulty,
          variant: t.kind,
        })),
      ),
    ),
  spec: ({ theme, difficulty, variant }) => {
    const type = TYPES.find((t) => t.kind === variant)!;
    const title = `${type.name} with ${theme} (${DIFFICULTY_LABEL[difficulty]})`;
    return {
      title,
      slug: `pre-writing-${variant}-${theme}-${difficulty.toLowerCase()}`,
      description: `${type.name} to trace from left to right, from one picture to another. ${difficulty === "EASY" ? "Big, wide rows for first pencil practice." : difficulty === "MEDIUM" ? "More rows, a little smaller." : "Smaller patterns for a steadier hand."}`,
      tags: ["pre-writing", variant, theme],
      skills: ["pencil-control"],
      grades: difficulty === "EASY" ? ["3-4"] : difficulty === "MEDIUM" ? ["3-4", "4-5"] : ["4-5", "5-6"],
      build: (paper) =>
        page(paper, title, type.instruction, (doc, top) =>
          lineRows(
            doc,
            top,
            variant as Pattern,
            difficulty,
            shuffle(themeArt(theme), rng(`${variant}${theme}${difficulty}`)),
          ),
        ),
    };
  },
};

/** Rows of dashed lines to trace, each from one picture to another (pre-writing and festival sheets). */
export function lineRows(doc: SheetDoc, top: number, variant: Pattern, difficulty: Difficulty, art: Art[]) {
  const level = LEVEL[difficulty];
  const step = (bottom(doc) - top) / level.rows;
  const icon = Math.min(46, step * 0.75);
  const x0 = MARGIN + icon + 12;
  const x1 = doc.width - MARGIN - icon - 12;
  for (let r = 0; r < level.rows; r++) {
    const yMid = top + step * r + step / 2;
    drawArt(doc, art[(r * 2) % art.length]!, MARGIN, yMid - icon / 2, icon);
    drawArt(doc, art[(r * 2 + 1) % art.length]!, doc.width - MARGIN - icon, yMid - icon / 2, icon);
    const amp = Math.min(level.amp, step * 0.62);
    const d = patternPath(variant, x0, x1, yMid, amp);
    doc.items.push({
      type: "path",
      d,
      x: 0,
      y: 0,
      scale: 1,
      stroke: INK.trace,
      width: level.width,
      dash: [level.width * 1.4, level.width * 2],
    });
    // Start dot (and for separate strokes, a dot on each).
    const starts = strokeStarts(d);
    for (const s of variant === "slanting" ? starts : starts.slice(0, 1))
      startDot(doc, s.start[0], s.start[1], level.width * 1.4);
  }
}

export const generate = makeGenerate(generator);
