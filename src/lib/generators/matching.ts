import "server-only";
import { MARGIN, contentWidth, strokeText, strokeTextWidth } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import { loadArt, themeNoun } from "@/lib/art/library";
import {
  COUNTING_THEMES,
  COUNTING_THEMES_WITH_SEASONAL,
  bottom,
  makeGenerate,
  page,
  range,
  rng,
  shuffle,
  themeArt,
} from "./common";
import { artGroup, dot, panel } from "./layout";
import type { Generator } from "./types";

type Kind = "number" | "letter";

export const generator: Generator = {
  section: "matching",
  name: "Matching",
  description: "Draw a line to match pictures with numbers, or pictures with their first letter.",
  category: "puzzles",
  subject: "numeracy",
  target: 60,
  combos: () =>
    (["number", "letter"] as Kind[]).flatMap((kind) =>
      // Letter matching uses everyday pictures whatever the theme, so it has no seasonal sets.
      (kind === "number" ? COUNTING_THEMES_WITH_SEASONAL : COUNTING_THEMES).flatMap((theme) =>
        range(1, 12).map((seed) => ({
          ageGroup: kind === "number" ? ("4-5" as const) : ("5-6" as const),
          theme,
          difficulty: seed % 4 === 1 || seed % 4 === 2 ? ("EASY" as const) : ("MEDIUM" as const),
          variant: `${kind}:${seed}`,
        })),
      ),
    ),
  spec: ({ variant, theme, difficulty }) => {
    const [kind, seed] = variant.split(":") as [Kind, string];
    const rand = rng(`match${variant}${theme}`);
    const rows = 5;
    if (kind === "number") {
      const max = difficulty === "EASY" ? 5 : 10;
      const counts = shuffle(range(1, max), rand).slice(0, rows);
      const art = shuffle(themeArt(theme), rand);
      const answers = shuffle(counts, rand);
      const title = `Match the ${themeNoun(theme)} to the numbers`;
      return {
        title: `${title} (1–${max}, set ${seed})`,
        slug: `matching-numbers-${theme}-${seed}`,
        description: `Count each group of ${themeNoun(theme)} and draw a line to the right number (1 to ${max}).`,
        tags: ["matching", "counting", theme],
        skills: ["counting", "number-recognition"],
        grades: max === 5 ? ["4-5"] : ["4-5", "5-6"],
        build: (paper) =>
          page(paper, title, "Count the pictures. Draw a line to the matching number.", (doc, top) => {
            const step = (bottom(doc) - top) / rows;
            const leftW = contentWidth(doc) * 0.6;
            counts.forEach((c, r) => {
              const y = top + r * step;
              panel(doc, MARGIN, y + 6, leftW, step - 12);
              const lines = Math.ceil(c / 5);
              artGroup(doc, art[r % art.length]!, c, MARGIN + 12, y + step / 2, Math.min(36, (step - 26) / lines - 6));
              dot(doc, MARGIN + leftW + 14, y + step / 2, 5);
              const v = answers[r]!;
              const cap = Math.min(40, step * 0.45);
              dot(doc, doc.width - MARGIN - 70, y + step / 2, 5);
              strokeText(
                doc,
                String(v),
                doc.width - MARGIN - 50 + (40 - strokeTextWidth(String(v), cap)) / 2,
                y + (step - cap) / 2,
                cap,
                "model",
              );
            });
          }),
      };
    }
    // letter: pictures with different first letters
    const pool = shuffle(
      [
        ...themeArt(theme),
        ...shuffle(
          loadArt().filter((a) => a.vector),
          rand,
        ),
      ],
      rand,
    ).filter((a) => /^[a-z]/i.test(a.word));
    const chosen: typeof pool = [];
    for (const a of pool) if (chosen.length < rows && !chosen.some((c) => c.word[0] === a.word[0])) chosen.push(a);
    const upper = difficulty === "EASY";
    const letters = shuffle(
      chosen.map((a) => (upper ? a.word[0]!.toUpperCase() : a.word[0]!.toLowerCase())),
      rand,
    );
    const title = `Match the pictures to their first letter`;
    return {
      title: `${title} (${theme}, ${upper ? "capitals" : "small letters"}, set ${seed})`,
      slug: `matching-letters-${theme}-${seed}`,
      description: `Say each picture’s name and match it to the letter it starts with: ${chosen.map((c) => c.word).join(", ")}.`,
      tags: ["matching", "phonics", "alphabet", theme],
      skills: ["letter-recognition"],
      grades: ["4-5", "5-6"],
      build: (paper) =>
        page(paper, title, "Say the name. Draw a line to the letter it starts with.", (doc, top) => {
          const step = (bottom(doc) - top) / rows;
          const size = Math.min(70, step - 16);
          chosen.forEach((a, r) => {
            const y = top + r * step;
            drawArt(doc, a, MARGIN + 20, y + (step - size) / 2, size);
            dot(doc, MARGIN + 20 + size + 24, y + step / 2, 5);
            dot(doc, doc.width - MARGIN - 80, y + step / 2, 5);
            const cap = Math.min(46, step * 0.5);
            const ch = letters[r]!;
            strokeText(
              doc,
              ch,
              doc.width - MARGIN - 56 + (40 - strokeTextWidth(ch, cap)) / 2,
              y + (step - cap) / 2,
              cap,
              "model",
            );
          });
        }),
    };
  },
};
export const generate = makeGenerate(generator);
