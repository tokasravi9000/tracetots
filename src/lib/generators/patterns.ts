import "server-only";
import { MARGIN, contentWidth } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import {
  COUNTING_THEMES,
  DIFFICULTY_LABEL,
  bottom,
  makeGenerate,
  page,
  range,
  rng,
  shuffle,
  themeArt,
  INK,
} from "./common";
import type { Difficulty, Generator } from "./types";

const UNITS: Record<Difficulty, string[]> = {
  EASY: ["AB"],
  MEDIUM: ["AB", "AAB", "ABB"],
  HARD: ["ABC", "AABB", "ABCC", "AAB"],
};

export const generator: Generator = {
  section: "patterns",
  name: "Patterns",
  description: "What comes next? Spot the pattern and draw or circle the next picture.",
  category: "puzzles",
  subject: "numeracy",
  target: 60,
  combos: () =>
    (["EASY", "MEDIUM", "HARD"] as Difficulty[]).flatMap((difficulty) =>
      COUNTING_THEMES.flatMap((theme) =>
        range(1, 10).map((seed) => ({
          ageGroup: difficulty === "EASY" ? ("4-5" as const) : ("5-6" as const),
          theme,
          difficulty,
          variant: String(seed),
        })),
      ),
    ),
  spec: ({ theme, difficulty, variant }) => {
    const rand = rng(`pattern${theme}${difficulty}${variant}`);
    const title = `What comes next? ${theme} patterns`;
    return {
      title: `${title} (${DIFFICULTY_LABEL[difficulty]}, set ${variant})`,
      slug: `patterns-${theme}-${difficulty.toLowerCase()}-${variant}`,
      description: `Five ${DIFFICULTY_LABEL[difficulty]} picture patterns (${UNITS[difficulty].join(", ")}). Find what comes next and circle it.`,
      tags: ["patterns", "what-comes-next", theme],
      skills: ["patterns", "problem-solving"],
      grades: difficulty === "EASY" ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(paper, title, "Look at the pattern. Circle the picture that comes next.", (doc, top) => {
          const rows = 5;
          const step = (bottom(doc) - top) / rows;
          const art = themeArt(theme);
          const cells = 6;
          const optW = 44;
          const gap = 6;
          const cell = Math.min(50, (contentWidth(doc) - 3 * (optW + 6) - 24 - gap * cells) / (cells + 1));
          for (let r = 0; r < rows; r++) {
            const y = top + r * step + (step - cell) / 2;
            const unit = UNITS[difficulty][Math.floor(rand() * UNITS[difficulty].length)]!;
            const letters = [...new Set(unit)];
            const pics = shuffle(art, rand).slice(0, letters.length);
            const map = Object.fromEntries(letters.map((l, i) => [l, pics[i % pics.length]!]));
            const seq = Array.from({ length: cells + 1 }, (_, i) => unit[i % unit.length]!);
            seq.slice(0, cells).forEach((l, i) => drawArt(doc, map[l]!, MARGIN + i * (cell + gap), y, cell));
            const qx = MARGIN + cells * (cell + gap);
            doc.items.push({
              type: "rect",
              x: qx,
              y,
              w: cell,
              h: cell,
              radius: 8,
              stroke: INK.muted,
              width: 1.4,
              dash: [4, 4],
            });
            doc.items.push({
              type: "line",
              x1: qx + cell + 12,
              y1: y - 4,
              x2: qx + cell + 12,
              y2: y + cell + 4,
              stroke: INK.ruling,
              width: 1,
            });
            const options = shuffle(
              letters.length >= 3
                ? letters.slice(0, 3)
                : [
                    ...letters,
                    ...shuffle(art, rand)
                      .filter((a) => !pics.includes(a))
                      .slice(0, 3 - letters.length)
                      .map((a) => a.id),
                  ],
              rand,
            );
            options.forEach((o, i) => {
              const a = map[o] ?? art.find((x) => x.id === o)!;
              drawArt(doc, a, qx + cell + 22 + i * (optW + 6), y + (cell - optW) / 2, optW);
            });
          }
        }),
    };
  },
};
export const generate = makeGenerate(generator);
