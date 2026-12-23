import "server-only";
import { themeNoun } from "@/lib/art/library";
import { MARGIN, contentWidth } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import { COUNTING_THEMES_WITH_SEASONAL, bottom, makeGenerate, page, range, rng, shuffle, themeArt } from "./common";
import { answerBox, panel, text } from "./layout";
import type { Generator } from "./types";

type Kind = "add" | "subtract" | "mixed";

export const generator: Generator = {
  section: "add-subtract",
  name: "Adding and taking away",
  description: "Picture sums up to 10: count, add or take away, and write the answer.",
  category: "counting",
  subject: "numeracy",
  target: 100,
  combos: () =>
    (["add", "subtract", "mixed"] as Kind[]).flatMap((kind) =>
      COUNTING_THEMES_WITH_SEASONAL.flatMap((theme) =>
        range(1, 15).map((seed) => ({
          ageGroup: "5-6" as const,
          theme,
          difficulty: kind === "mixed" ? ("HARD" as const) : ("MEDIUM" as const),
          variant: `${kind}:${seed}`,
        })),
      ),
    ),
  spec: ({ variant, theme }) => {
    const [kind, seed] = variant.split(":") as [Kind, string];
    const rand = rng(`addsub${variant}${theme}`);
    const names: Record<Kind, string> = {
      add: "Picture addition",
      subtract: "Picture subtraction",
      mixed: "Add and take away",
    };
    const title = `${names[kind]} up to 10: ${themeNoun(theme)}`;
    const rows = 5;
    const problems = Array.from({ length: rows }, (_, i) => {
      const op = kind === "mixed" ? (i % 2 === 0 ? "+" : "−") : kind === "add" ? "+" : "−";
      if (op === "+") {
        const a = 1 + Math.floor(rand() * 5);
        const b = 1 + Math.floor(rand() * Math.min(5, 10 - a));
        return { op, a, b };
      }
      const a = 3 + Math.floor(rand() * 8); // 3..10
      const b = 1 + Math.floor(rand() * (a - 1));
      return { op, a, b };
    });
    return {
      title: `${title} (set ${seed})`,
      slug: `${kind === "mixed" ? "add-and-subtract" : kind === "add" ? "addition" : "subtraction"}-${theme}-${seed}`,
      description: `${rows} picture sums up to 10 with ${themeNoun(theme)}. ${kind === "subtract" ? "Cross out pictures to take away." : "Count the groups, then write the answer."}`,
      tags: [
        "maths",
        kind === "add" ? "addition" : kind === "subtract" ? "subtraction" : "addition-and-subtraction",
        theme,
      ],
      skills:
        kind === "add"
          ? ["addition", "counting"]
          : kind === "subtract"
            ? ["subtraction", "counting"]
            : ["addition", "subtraction"],
      grades: ["5-6"],
      build: (paper) =>
        page(
          paper,
          title,
          kind === "subtract"
            ? "Count. The crossed-out ones go away. How many are left?"
            : "Count the pictures. Write the answer in the box.",
          (doc, top) => {
            const art = shuffle(themeArt(theme), rand);
            const step = (bottom(doc) - top) / rows;
            const box = Math.min(46, step - 46);
            problems.forEach((p, r) => {
              const y = top + r * step;
              const pic = art[r % art.length]!;
              panel(doc, MARGIN, y + 4, contentWidth(doc), step - 8);
              const midY = y + (step - 30) / 2;
              if (p.op === "+") {
                const size = Math.min(38, (contentWidth(doc) - 300) / (p.a + p.b));
                let x = MARGIN + 14;
                for (let i = 0; i < p.a; i++) drawArt(doc, pic, x + i * (size + 4), midY - size / 2, size);
                x += p.a * (size + 4) + 8;
                text(doc, "+", x + 8, midY + 9, 28, { bold: true, align: "center" });
                x += 26;
                for (let i = 0; i < p.b; i++) drawArt(doc, pic, x + i * (size + 4), midY - size / 2, size);
              } else {
                const size = Math.min(28, (step - 50) / 2 - 4);
                for (let i = 0; i < p.a; i++) {
                  const px = MARGIN + 14 + (i % 5) * (size + 5);
                  const py = midY - size - 2 + Math.floor(i / 5) * (size + 4);
                  drawArt(doc, pic, px, py, size);
                  if (i >= p.a - p.b)
                    doc.items.push({
                      type: "path",
                      d: `M${px} ${py} L${px + size} ${py + size} M${px + size} ${py} L${px} ${py + size}`,
                      x: 0,
                      y: 0,
                      scale: 1,
                      stroke: "#D93B30",
                      width: 2.4,
                    });
                }
              }
              // The sum, with a box for the answer.
              const sumY = y + step - 16;
              const sx = doc.width - MARGIN - 210;
              text(doc, `${p.a}  ${p.op}  ${p.b}  =`, sx, sumY - 6, 26, { bold: true });
              answerBox(doc, doc.width - MARGIN - box - 12, sumY - box + 4, box);
            });
          },
        ),
    };
  },
};
export const generate = makeGenerate(generator);
