import "server-only";
import { MARGIN, marginLine, practiceRow, strokeText, strokeTextWidth } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import { bottom, makeGenerate, page, range, rng, shuffle, themeArt } from "./common";
import { dot, tenFrames, text } from "./layout";
import type { Generator } from "./types";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty"];
const word = (n: number) => (n < 20 ? ONES[n]! : TENS[Math.floor(n / 10)]! + (n % 10 ? `-${ONES[n % 10]}` : ""));
const THEMES = ["fruits", "animals", "vehicles", "nature", "vegetables", "festivals", "school", "home"];
type Mode = "trace" | "trace-write";

export const generator: Generator = {
  section: "numbers",
  name: "Number tracing",
  description: "Numbers 1 to 20 with start dots and arrows, pictures or ten-frames to count, and lines to write.",
  category: "counting",
  subject: "numeracy",
  target: 40, // 1–20; 21–50 are made for the Numbers 1–50 pack
  combos: () =>
    range(1, 50).flatMap((n) =>
      (["trace", "trace-write"] as Mode[]).map((mode) => ({
        ageGroup: n <= 10 ? ("3-4" as const) : n <= 20 ? ("4-5" as const) : ("5-6" as const),
        theme: THEMES[n % THEMES.length]!,
        difficulty: n <= 10 ? ("EASY" as const) : n <= 20 ? ("MEDIUM" as const) : ("HARD" as const),
        variant: `${n}:${mode}`,
      })),
    ),
  spec: ({ variant, theme }) => {
    const [ns, mode] = variant.split(":") as [string, Mode];
    const n = Number(ns);
    const name = word(n);
    const title = mode === "trace" ? `Trace the number ${n}` : `Trace and write the number ${n}`;
    const art = shuffle(themeArt(theme), rng(`n${n}${theme}`))[0]!;
    return {
      title,
      slug: `number-${n}-${mode}`,
      description: `Trace a big ${n}, ${n <= 10 ? `count ${n} ${n === 1 ? art.word : art.plural}` : n <= 20 ? `count ${n} dots in the ten-frames` : `count ${n} dots in rows of ten`} and practise writing ${name}.${mode === "trace-write" ? " Includes empty lines to write alone." : ""}`,
      tags: ["numbers", `number-${n}`, n <= 10 ? "numbers-1-10" : n <= 20 ? "numbers-11-20" : "numbers-21-50"],
      skills: ["number-formation", "number-recognition", "counting"],
      grades: n <= 10 ? ["3-4", "4-5"] : n <= 20 ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(
          paper,
          title,
          mode === "trace" ? "Start at the green dot and follow the arrow." : "Trace the numbers, then write your own.",
          (doc, top) => {
            marginLine(doc);
            const big = 140;
            strokeText(doc, String(n), MARGIN + 6, top + 10, big, "trace", { arrows: true });
            text(doc, name, MARGIN + 6, top + big + 44, 22, { bold: true });
            const areaX = MARGIN + 30 + strokeTextWidth(String(n), big) + 20;
            if (n <= 10) {
              const perLine = 5;
              const size = Math.min(52, (doc.width - MARGIN - areaX) / perLine - 6);
              for (let i = 0; i < n; i++)
                drawArt(
                  doc,
                  art,
                  areaX + (i % perLine) * (size + 6),
                  top + 14 + Math.floor(i / perLine) * (size + 8),
                  size,
                );
            } else if (n <= 20) {
              tenFrames(doc, n, areaX, top + 20, Math.min(26, (doc.width - MARGIN - areaX) / 5));
            } else {
              // Rows of ten dots: easy to count in tens, then ones.
              const cell = Math.min(15, (doc.width - MARGIN - areaX) / 10);
              for (let i = 0; i < n; i++) {
                dot(doc, areaX + (i % 10) * cell + cell / 2, top + 24 + Math.floor(i / 10) * (cell + 6), cell * 0.36);
              }
            }
            let y = top + big + 74;
            const cap = 54;
            let r = 0;
            while (y + cap * 1.4 <= bottom(doc)) {
              const write = mode === "trace-write" && r % 2 === 1;
              practiceRow(doc, String(n), y, cap, write ? { copies: 1 } : { model: r === 0 });
              y += cap * 1.4 + 20;
              r++;
            }
          },
        ),
    };
  },
};
export const generate = makeGenerate(generator);
