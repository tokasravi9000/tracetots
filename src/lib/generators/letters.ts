import "server-only";
import {
  MARGIN,
  contentWidth,
  handwritingLines,
  marginLine,
  practiceRow,
  strokeText,
  strokeTextWidth,
} from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import { loadArt, type Art } from "@/lib/art/library";
import { bottom, capitalize, makeGenerate, page, range } from "./common";
import { text } from "./layout";
import type { Generator } from "./types";

const ALPHABET = range(65, 90).map((c) => String.fromCharCode(c));

/** First picture whose word starts with the letter (for a friendly corner picture). */
export function pictureFor(letter: string): Art | undefined {
  return loadArt().find((a) => a.vector && a.word.toLowerCase().startsWith(letter.toLowerCase()));
}

type Mode = "trace" | "trace-write";

function letterSheet(kind: "capital" | "small", letter: string, mode: Mode) {
  const ch = kind === "capital" ? letter.toUpperCase() : letter.toLowerCase();
  const label = kind === "capital" ? `capital ${letter.toUpperCase()}` : `small ${letter.toLowerCase()}`;
  const title = `Trace the letter ${ch}`;
  const instruction =
    mode === "trace"
      ? "Start at the green dot and follow the arrow."
      : "Trace the letters, then write your own on the empty lines.";
  return {
    title: mode === "trace" ? title : `Trace and write the letter ${ch}`,
    build: (paper: "A4" | "LETTER") =>
      page(paper, mode === "trace" ? title : `Trace and write ${ch}`, instruction, (doc, top) => {
        marginLine(doc);
        const pic = pictureFor(letter);
        if (pic) {
          drawArt(doc, pic, doc.width - MARGIN - 64, 30, 64);
        }
        // Big model + dashed copies with arrows.
        let y = top + 8;
        practiceRow(doc, ch, y, 96, { copies: 3 });
        y += 96 * 1.4 + 22;
        const cap = 54;
        const step = cap * 1.4 + 20;
        let r = 0;
        while (y + cap * 1.4 <= bottom(doc)) {
          const write = mode === "trace-write" && r % 2 === 1;
          practiceRow(doc, ch, y, cap, write ? { copies: 1 } : { model: r === 0 });
          y += step;
          r++;
        }
      }),
    label,
  };
}

function makeLetterGenerator(kind: "capital" | "small"): Generator {
  return {
    section: kind === "capital" ? "capital-letters" : "small-letters",
    name: kind === "capital" ? "Capital letters" : "Small letters",
    description:
      kind === "capital"
        ? "Capital letters A to Z with start dots and arrows. Trace only, or trace and write."
        : "Small letters a to z with start dots and arrows. Trace only, or trace and write.",
    category: "tracing",
    subject: "literacy",
    target: 52,
    combos: () =>
      ALPHABET.flatMap((letter) =>
        (["trace", "trace-write"] as Mode[]).map((mode) => ({
          ageGroup: kind === "capital" ? (mode === "trace" ? ("3-4" as const) : ("4-5" as const)) : ("5-6" as const),
          theme: "letters",
          difficulty: mode === "trace" ? ("EASY" as const) : ("MEDIUM" as const),
          variant: `${letter}:${mode}`,
        })),
      ),
    spec: ({ variant }) => {
      const [letter, mode] = variant.split(":") as [string, Mode];
      const sheet = letterSheet(kind, letter, mode);
      return {
        title: sheet.title,
        slug: `${kind}-letter-${letter.toLowerCase()}-${mode}`,
        description: `${capitalize(sheet.label)} with green start dots and arrows that show which way to go.${mode === "trace-write" ? " Empty lines in between for writing on their own." : ""}`,
        tags: ["alphabet", `letter-${letter.toLowerCase()}`, kind === "capital" ? "capital-letters" : "small-letters"],
        skills: ["letter-formation", "letter-recognition", "pencil-control"],
        grades:
          kind === "capital"
            ? mode === "trace"
              ? ["3-4", "4-5"]
              : ["4-5", "5-6"]
            : mode === "trace"
              ? ["4-5", "5-6"]
              : ["5-6"],
        build: sheet.build,
      };
    },
  };
}

export const capitalGenerator = makeLetterGenerator("capital");
export const smallGenerator = makeLetterGenerator("small");
export const generateCapital = makeGenerate(capitalGenerator);
export const generateSmall = makeGenerate(smallGenerator);

// ───────── Letter + picture ─────────

export const letterPictureGenerator: Generator = {
  section: "letter-picture",
  name: "Letter and picture",
  description: "A is for apple: a big letter, a picture to colour and the word to trace.",
  category: "tracing",
  subject: "literacy",
  target: 78,
  combos: () =>
    ALPHABET.flatMap((letter) =>
      loadArt()
        .filter((a) => a.word.toLowerCase().startsWith(letter.toLowerCase()) && /^[a-z ]+$/i.test(a.word))
        .slice(0, 3)
        .map((a) => ({
          ageGroup: "4-5" as const,
          theme: a.theme,
          difficulty: "EASY" as const,
          variant: `${letter}:${a.id}`,
        })),
    ),
  spec: ({ variant }) => {
    const [letter, artId] = variant.split(":") as [string, string];
    const art = loadArt().find((a) => a.id === artId)!;
    const word = art.word.toLowerCase();
    const title = `${letter} is for ${word}`;
    return {
      title,
      slug: `letter-${letter.toLowerCase()}-for-${word.replace(/\s+/g, "-")}`,
      description: `${letter} is for ${word}: trace the big and small ${letter}, colour the ${word} and trace the word.`,
      tags: ["alphabet", `letter-${letter.toLowerCase()}`, "phonics", art.theme],
      skills: ["letter-recognition", "letter-formation", "colours"],
      grades: ["4-5", "5-6"],
      build: (paper) =>
        page(paper, title, `Say “${letter} for ${word}”. Trace, then colour the picture.`, (doc, top) => {
          const picSize = 190;
          drawArt(doc, art, MARGIN, top + 4, picSize, { width: 3 });
          const right = MARGIN + picSize + 24;
          strokeText(doc, `${letter}${letter.toLowerCase()}`, right, top + 30, 120, "trace", { arrows: true });
          const wordCap = Math.min(64, ((doc.width - MARGIN - right) / Math.max(1, strokeTextWidth(word, 100))) * 100);
          text(doc, word, right, top + 30 + 120 + 40, 26, { bold: true });
          let y = top + picSize + 36;
          const cap = 48;
          const rows = [`${letter}`, `${letter.toLowerCase()}`, word, ""];
          for (const row of rows) {
            if (y + cap * 1.4 > bottom(doc)) break;
            if (row)
              practiceRow(doc, row, y, row === word ? Math.min(cap, wordCap) : cap, {
                copies: row === word ? 2 : undefined,
              });
            else handwritingLines(doc, MARGIN, y, contentWidth(doc), cap);
            y += cap * 1.4 + 18;
          }
        }),
    };
  },
};
export const generateLetterPicture = makeGenerate(letterPictureGenerator);
