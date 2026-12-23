import "server-only";
import { themeNoun } from "@/lib/art/library";
import { MARGIN, contentWidth, strokeText, strokeTextWidth } from "@/lib/sheets/blocks";
import {
  COUNTING_THEMES_WITH_SEASONAL,
  bottom,
  capitalize,
  makeGenerate,
  page,
  range,
  rng,
  shuffle,
  themeArt,
  INK,
} from "./common";
import { answerBox, artGroup, panel } from "./layout";
import type { Generator } from "./types";

type Kind = "circle" | "write" | "more";

export const generator: Generator = {
  section: "counting",
  name: "Counting",
  description: "Count pictures and circle or write the number, or find the group with more. Numbers 1–10 and 1–20.",
  category: "counting",
  subject: "numeracy",
  target: 150,
  combos: () =>
    (["circle", "write", "more"] as Kind[]).flatMap((kind) =>
      [10, 20].flatMap((max) =>
        COUNTING_THEMES_WITH_SEASONAL.flatMap((theme) =>
          range(1, kind === "more" ? 6 : 12).map((seed) => ({
            ageGroup: max === 10 ? ("4-5" as const) : ("5-6" as const),
            theme,
            difficulty: max === 10 ? ("EASY" as const) : ("HARD" as const),
            variant: `${kind}:${max}:${seed}`,
          })),
        ),
      ),
    ),
  spec: ({ variant, theme }) => {
    const [kind, maxS, seed] = variant.split(":") as [Kind, string, string];
    const max = Number(maxS);
    const rand = rng(`count${variant}${theme}`);
    const art = shuffle(themeArt(theme), rand);
    const rows = max === 20 ? 4 : 5;
    const counts = shuffle(range(max === 20 ? 6 : 1, max), rand).slice(0, rows);
    const noun = themeNoun(theme);
    const label = capitalize(noun);
    const titles: Record<Kind, string> = {
      circle: `Count and circle: ${noun} 1–${max}`,
      write: `Count and write: ${noun} 1–${max}`,
      more: `Which group has more? ${label} 1–${max}`,
    };
    const instruction: Record<Kind, string> = {
      circle: "Count the pictures. Circle the right number.",
      write: "Count the pictures. Write the number in the box.",
      more: "Count both groups. Circle the group with more.",
    };
    return {
      title: `${titles[kind]} (set ${seed})`,
      slug: `counting-${kind}-${theme}-1-${max}-set-${seed}`,
      description: `${instruction[kind]} Pictures of ${noun}, numbers up to ${max}.`,
      tags: ["counting", `numbers-1-${max}`, theme, kind === "more" ? "more-or-fewer" : `count-and-${kind}`],
      skills:
        kind === "more"
          ? ["comparing", "counting"]
          : ["counting", kind === "write" ? "number-formation" : "number-recognition"],
      grades: max === 10 ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(paper, titles[kind], instruction[kind], (doc, top) => {
          const step = (bottom(doc) - top) / rows;
          for (let r = 0; r < rows; r++) {
            const y = top + r * step;
            const pic = art[r % art.length]!;
            const count = counts[r]!;
            if (kind === "more") {
              const other = Math.max(1, Math.min(max, count + (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * 3))));
              const half = contentWidth(doc) / 2;
              const lines = Math.ceil(Math.max(count, other) / 5);
              const size = Math.min(34, (step - 30) / lines - 6, (half - 40) / 5 - 6);
              for (const [i, c] of [count, other].entries()) {
                panel(doc, MARGIN + i * half + 4, y + 6, half - 8, step - 12);
                artGroup(doc, pic, c, MARGIN + i * half + 18, y + step / 2, size);
              }
              continue;
            }
            const lines = Math.ceil(count / 5);
            const size = Math.min(48, (step - 26) / lines - 6);
            const boxW = kind === "circle" ? 200 : 70;
            panel(doc, MARGIN, y + 6, contentWidth(doc) - boxW - 16, step - 12);
            artGroup(doc, pic, count, MARGIN + 14, y + step / 2, size);
            if (kind === "write") {
              const box = Math.min(64, step - 24);
              answerBox(doc, doc.width - MARGIN - box, y + (step - box) / 2, box);
            } else {
              const options = shuffle(
                [
                  count,
                  ...shuffle(
                    range(1, max).filter((v) => v !== count && Math.abs(v - count) <= 3),
                    rand,
                  ).slice(0, 2),
                ],
                rand,
              );
              const cap = Math.min(36, step * 0.4);
              options.forEach((v, i) => {
                const w = strokeTextWidth(String(v), cap);
                strokeText(
                  doc,
                  String(v),
                  doc.width - MARGIN - boxW + i * 68 + (40 - w) / 2,
                  y + (step - cap) / 2,
                  cap,
                  "model",
                );
              });
            }
          }
          doc.items.push({
            type: "line",
            x1: MARGIN,
            y1: bottom(doc),
            x2: doc.width - MARGIN,
            y2: bottom(doc),
            stroke: INK.ruling,
            width: 0.5,
          });
        }),
    };
  },
};
export const generate = makeGenerate(generator);
