import "server-only";
import { MARGIN, contentWidth, shape } from "@/lib/sheets/blocks";
import { SHAPES, type ShapeName } from "@/lib/sheets/shapes";
import { bottom, makeGenerate, page, rng, shuffle, INK } from "./common";
import { text } from "./layout";
import type { Difficulty, Generator } from "./types";

const BASIC: ShapeName[] = ["circle", "square", "triangle", "rectangle", "star", "heart", "diamond", "oval"];
type Kind = "trace" | "colour" | "find";

export const generator: Generator = {
  section: "shapes",
  name: "Shapes",
  description: "Trace shapes, colour them and find the hidden shapes.",
  category: "drawing",
  subject: "art-motor",
  target: 30,
  combos: () => [
    ...BASIC.map((s) => ({
      ageGroup: "3-4" as const,
      theme: "shapes",
      difficulty: "EASY" as Difficulty,
      variant: `trace:${s}`,
    })),
    ...(["EASY", "MEDIUM", "HARD"] as Difficulty[]).map((d) => ({
      ageGroup: "3-4" as const,
      theme: "shapes",
      difficulty: d,
      variant: `trace-mix:${d}`,
    })),
    ...(["EASY", "MEDIUM", "HARD"] as Difficulty[]).map((d) => ({
      ageGroup: "3-4" as const,
      theme: "shapes",
      difficulty: d,
      variant: `colour:${d}`,
    })),
    ...BASIC.flatMap((s) =>
      (["EASY", "MEDIUM"] as Difficulty[]).map((d) => ({
        ageGroup: d === "EASY" ? ("3-4" as const) : ("4-5" as const),
        theme: "shapes",
        difficulty: d,
        variant: `find:${s}:${d}`,
      })),
    ),
  ],
  spec: ({ variant, difficulty }) => {
    const [kind, a] = variant.split(":") as [Kind | "trace-mix", string];
    const rand = rng(`shapes${variant}`);
    const level = difficulty === "EASY" ? "big" : difficulty === "MEDIUM" ? "medium" : "small";
    if (kind === "trace") {
      const s = a as ShapeName;
      const plural = SHAPES[s].plural;
      const title = `Trace the ${plural}`;
      return {
        title,
        slug: `shapes-trace-${plural}`,
        description: `Big and small ${plural} to trace along the dotted lines, then colour in.`,
        tags: ["shapes", s],
        skills: ["shapes", "pencil-control"],
        grades: ["3-4", "4-5"],
        build: (paper) =>
          page(paper, title, `Trace each ${SHAPES[s].label}. Then colour them in.`, (doc, top) => {
            const sizes = [150, 110, 80, 110, 150, 80];
            const cols = 2;
            const cellW = contentWidth(doc) / cols;
            const cellH = (bottom(doc) - top) / 3;
            sizes.forEach((size, i) => {
              const sz = Math.min(size, cellH - 16);
              shape(
                doc,
                s,
                MARGIN + (i % cols) * cellW + (cellW - sz) / 2,
                top + Math.floor(i / cols) * cellH + (cellH - sz) / 2,
                sz,
                { stroke: INK.trace, width: 3, dash: [6, 7] },
              );
            });
          }),
      };
    }
    if (kind === "trace-mix" || kind === "colour") {
      const count = difficulty === "EASY" ? 4 : difficulty === "MEDIUM" ? 6 : 9;
      const names = shuffle(BASIC, rand).slice(0, count);
      const trace = kind === "trace-mix";
      const title = trace ? `Trace the shapes (${level})` : `Colour the shapes (${level})`;
      return {
        title,
        slug: `shapes-${trace ? "trace" : "colour"}-${difficulty.toLowerCase()}`,
        description: `${count} ${level} shapes to ${trace ? "trace and name" : "colour and name"}: ${names.join(", ")}.`,
        tags: ["shapes"],
        skills: ["shapes", trace ? "pencil-control" : "colours"],
        grades: difficulty === "HARD" ? ["4-5"] : ["3-4", "4-5"],
        build: (paper) =>
          page(
            paper,
            title,
            trace ? "Trace each shape. Say its name out loud." : "Colour each shape. Say its name out loud.",
            (doc, top) => {
              const cols = count === 4 ? 2 : 3;
              const rows = Math.ceil(count / cols);
              const cellW = contentWidth(doc) / cols;
              const cellH = (bottom(doc) - top) / rows;
              const size = Math.min(cellW, cellH) - 48;
              names.forEach((n, i) => {
                const cx = MARGIN + (i % cols) * cellW + cellW / 2;
                const cy = top + Math.floor(i / cols) * cellH;
                shape(
                  doc,
                  n,
                  cx - size / 2,
                  cy + 6,
                  size,
                  trace ? { stroke: INK.trace, width: 3, dash: [6, 7] } : { width: 3 },
                );
                text(doc, SHAPES[n].label, cx, cy + size + 30, 16, { align: "center" });
              });
            },
          ),
      };
    }
    // find: a grid of mixed shapes; colour every target shape.
    const target = a as ShapeName;
    const cells = difficulty === "EASY" ? 12 : 20;
    const others = BASIC.filter((s) => s !== target);
    const grid = shuffle(
      [
        ...Array(Math.round(cells * 0.35)).fill(target),
        ...Array.from({ length: cells - Math.round(cells * 0.35) }, () => others[Math.floor(rand() * others.length)]!),
      ],
      rand,
    ) as ShapeName[];
    const plural = SHAPES[target].plural;
    const title = `Find the ${plural}`;
    return {
      title: `${title} (${level})`,
      slug: `shapes-find-${plural}-${difficulty.toLowerCase()}`,
      description: `Look carefully and colour every ${SHAPES[target].label}. How many did you find?`,
      tags: ["shapes", target, "find-the-shape"],
      skills: ["shapes", "counting"],
      grades: difficulty === "EASY" ? ["3-4", "4-5"] : ["4-5", "5-6"],
      build: (paper) =>
        page(paper, title, `Colour every ${SHAPES[target].label}. How many are there?`, (doc, top) => {
          const cols = difficulty === "EASY" ? 3 : 4;
          const rows = Math.ceil(cells / cols);
          const cellW = contentWidth(doc) / cols;
          const cellH = (bottom(doc) - top - 50) / rows;
          const size = Math.min(cellW, cellH) - 22;
          grid.forEach((n, i) => {
            const jitter = (rand() - 0.5) * 10;
            shape(
              doc,
              n,
              MARGIN + (i % cols) * cellW + (cellW - size) / 2 + jitter,
              top + Math.floor(i / cols) * cellH + (cellH - size) / 2,
              size,
              { width: 2.4 },
            );
          });
          text(doc, `I found ______ ${plural}.`, MARGIN, bottom(doc) - 10, 18);
        }),
    };
  },
};
export const generate = makeGenerate(generator);
