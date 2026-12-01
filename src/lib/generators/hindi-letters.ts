import "server-only";
import { MARGIN, contentWidth } from "@/lib/sheets/blocks";
import { deva, devaWidth, hindiLines, label, practiceRowHi, rowHeight, sizeFor } from "@/lib/sheets/hindi-blocks";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { simpleVyanjan, swarLetters, vyanjanLetters, wordsFor, matraList, type Letter } from "@/lib/hindi/data";
import { bottom, page, rng, range, shuffle } from "./common";
import { HINDI, artFor, picture, romanSlugOf, withArt } from "./hindi-common";
import type { AgeGroup, Generator } from "./types";

type Mode = "trace" | "trace-write";
const GAP = 14;

/** Rows of one letter: first row model + traces, then trace rows (and blank rows in "trace-write"). */
function letterRows(doc: SheetDoc, letter: string, top: number, age: AgeGroup, mode: Mode) {
  const size = sizeFor(age);
  const h = rowHeight(size);
  let y = top + 4;
  let r = 0;
  while (y + h <= bottom(doc)) {
    const blank = mode === "trace-write" && r % 2 === 1;
    practiceRowHi(doc, letter, MARGIN, y, contentWidth(doc), size, { model: r === 0, blank });
    y += h + GAP;
    r++;
  }
}

/** Small corner picture with its word, when the letter has one with art. */
function cornerPicture(doc: SheetDoc, letter: string) {
  const w = withArt(wordsFor(letter))[0];
  if (!w) return;
  picture(doc, w, doc.width - MARGIN - 62, 22, 62);
}

function letterGenerator(kind: "swar" | "vyanjan"): Generator {
  const isSwar = kind === "swar";
  return {
    ...HINDI,
    section: isSwar ? "hindi-swar" : "hindi-vyanjan",
    name: isSwar ? "Swar tracing" : "Vyanjan tracing",
    nativeName: isSwar ? "स्वर" : "व्यंजन",
    description: isSwar
      ? "Hindi vowels अ to अः, large dotted letters on 4-line Hindi guides. Trace only, or trace and write."
      : "Hindi consonants क to ज्ञ, dotted letters on 4-line Hindi guides. Trace only, or trace and write.",
    category: "tracing",
    subject: "literacy",
    target: isSwar ? 26 : 74,
    combos: () =>
      (isSwar ? swarLetters() : vyanjanLetters()).flatMap((l) =>
        (["trace", "trace-write"] as Mode[]).map((mode) => ({
          ageGroup: (isSwar && mode === "trace" ? "3-4" : "4-5") as AgeGroup,
          theme: "letters",
          difficulty: mode === "trace" ? ("EASY" as const) : ("MEDIUM" as const),
          variant: `${l.letter}:${mode}`,
        })),
      ),
    spec: ({ variant, ageGroup }) => {
      const [letter, mode] = variant.split(":") as [string, Mode];
      const l = (isSwar ? swarLetters() : vyanjanLetters()).find((x) => x.letter === letter)!;
      const word = isSwar ? "स्वर" : "व्यंजन";
      const english = `Hindi ${isSwar ? "vowel" : "consonant"} ${l.roman}`;
      return {
        title: `${word} ${letter}`,
        subtitle: mode === "trace" ? `${english} tracing` : `${english}: trace and write`,
        slug: `hindi-${kind}-${romanSlugOf(l)}-${mode}`,
        description: `${english} (${letter}) in big dotted letters on the 4-line Hindi guide, with the headline (shirorekha) on the blue line.${mode === "trace-write" ? " Empty rows in between for writing alone." : ""}`,
        tags: ["hindi", "varnamala", isSwar ? "swar" : "vyanjan", `hindi-${romanSlugOf(l)}`],
        skills: ["letter-formation", "letter-recognition", "pencil-control"],
        grades: isSwar ? (mode === "trace" ? ["3-4", "4-5"] : ["4-5"]) : mode === "trace" ? ["4-5"] : ["4-5", "5-6"],
        reviewLists: [kind],
        build: (paper) =>
          page(paper, `${word} ${letter}  (${l.roman})`, mode === "trace" ? "Trace the dotted letters. Keep the top line on the blue line." : "Trace the letters, then write your own on the empty rows.", (doc, top) => {
            cornerPicture(doc, letter);
            letterRows(doc, letter, top, ageGroup, mode);
          }),
      };
    },
  };
}

export const swarGenerator = letterGenerator("swar");
export const vyanjanGenerator = letterGenerator("vyanjan");

// ───────── अ से अनार: letter + picture ─────────

const lettersWithPictures = () => [...swarLetters(), ...vyanjanLetters()].flatMap((l) => withArt(wordsFor(l.letter)).slice(0, 2).map((w) => ({ l, w })));

export const letterPictureHiGenerator: Generator = {
  ...HINDI,
  section: "hindi-letter-picture",
  name: "Letter and picture",
  nativeName: "अ से अनार",
  description: "अ से अनार: a big Hindi letter, a picture to colour and the word to trace.",
  category: "tracing",
  subject: "literacy",
  target: 100,
  combos: () =>
    lettersWithPictures().map(({ l, w }) => ({
      ageGroup: (swarLetters().includes(l) ? "3-4" : "4-5") as AgeGroup,
      theme: artFor(w)?.theme ?? "letters",
      difficulty: "EASY" as const,
      variant: `${l.letter}:${w.word}`,
    })),
  spec: ({ variant, ageGroup }) => {
    const [letter, wordText] = variant.split(":") as [string, string];
    const all = [...swarLetters(), ...vyanjanLetters()];
    const l = all.find((x) => x.letter === letter)!;
    const w = wordsFor(letter).find((x) => x.word === wordText)!;
    const isSwar = swarLetters().includes(l);
    return {
      title: `${letter} से ${w.word}`,
      subtitle: `Hindi letter ${l.roman} for ${w.meaning}`,
      slug: `hindi-${romanSlugOf(l)}-se-${w.meaning.replace(/[^a-z]+/gi, "-").toLowerCase()}`,
      description: `${letter} से ${w.word} (${l.roman} for ${w.meaning}): colour the picture, then trace the letter and the word.`,
      tags: ["hindi", "varnamala", "picture-words", `hindi-${romanSlugOf(l)}`],
      skills: ["letter-recognition", "letter-formation", "colours"],
      grades: isSwar ? ["3-4", "4-5"] : ["4-5", "5-6"],
      reviewLists: [isSwar ? "swar" : "vyanjan", "words.byLetter"],
      build: (paper) =>
        page(paper, `${letter} से ${w.word}`, "Say the word. Colour the picture. Trace the letter and the word.", (doc, top) => {
          const cw = contentWidth(doc);
          const big = sizeFor("3-4") * 0.9;
          // Big letter on the left, picture on the right.
          const lh = rowHeight(big);
          const base = hindiLines(doc, MARGIN, top + 6, cw * 0.42, big);
          deva(doc, letter, MARGIN + 10, base, big, "model");
          const pic = Math.min(cw * 0.52, lh + 30);
          picture(doc, w, MARGIN + cw - pic, top, pic);
          let y = top + Math.max(lh, pic) + 18;
          label(doc, `${letter} से ${w.word}  ·  ${l.roman} for ${w.meaning}`, MARGIN, y + 8, 15, { color: INK.muted });
          y += 22;
          const size = sizeFor(ageGroup === "3-4" ? "4-5" : "5-6");
          const h = rowHeight(size);
          if (y + h <= bottom(doc)) y += practiceRowHi(doc, letter, MARGIN, y, cw, size, { model: false }) + GAP;
          const wsize = Math.min(size, (cw * 0.42) / Math.max(1, devaWidth(w.word, 1)));
          while (y + rowHeight(wsize) <= bottom(doc)) y += practiceRowHi(doc, w.word, MARGIN, y, cw, wsize, { model: false }) + GAP;
        }),
    };
  },
};

// ───────── Barakhadi: क का कि की … ─────────

export const barakhadiGenerator: Generator = {
  ...HINDI,
  section: "hindi-barakhadi",
  name: "Barakhadi",
  nativeName: "बारहखड़ी",
  description: "Barakhadi for each consonant: क का कि की कु कू के कै को कौ कं कः, to read and trace.",
  category: "tracing",
  subject: "literacy",
  target: 36,
  combos: () => vyanjanLetters().map((l) => ({ ageGroup: "5-6" as AgeGroup, theme: "letters", difficulty: "MEDIUM" as const, variant: l.letter })),
  spec: ({ variant }) => {
    const l = vyanjanLetters().find((x) => x.letter === variant)!;
    const forms = barakhadi(l);
    return {
      title: `${l.letter} की बारहखड़ी`,
      subtitle: `Barakhadi of ${l.roman}`,
      slug: `hindi-barakhadi-${romanSlugOf(l)}`,
      description: `The barakhadi of ${l.letter} (${l.roman}) with every matra: ${forms.join(" ")}. Read each one aloud and trace it.`,
      tags: ["hindi", "barakhadi", "matra", `hindi-${romanSlugOf(l)}`],
      skills: ["letter-recognition", "letter-formation"],
      grades: ["5-6"],
      reviewLists: ["vyanjan", "matras"],
      build: (paper) =>
        page(paper, `${l.letter} की बारहखड़ी  (barakhadi)`, "Read each one aloud. Trace the dotted ones.", (doc, top) => {
          const cw = contentWidth(doc);
          const colW = (cw - 16) / 2;
          const rows = Math.ceil(forms.length / 2);
          const avail = bottom(doc) - top - 6;
          let size = 64;
          while (size > 36 && rows * (rowHeight(size) + 8) > avail) size -= 2;
          const h = rowHeight(size) + 8;
          forms.forEach((f, i) => {
            const x = MARGIN + (i < rows ? 0 : colW + 16);
            const y = top + 6 + (i % rows) * h;
            practiceRowHi(doc, f, x, y, colW, size, { model: true, copies: 3 });
          });
        }),
    };
  },
};

/** क, का, कि, … in matra order (follows the syllabus switches). */
export function barakhadi(l: Letter) {
  return [l.letter, ...matraList().map((m) => l.letter + m.matra)];
}

// ───────── Missing letter ─────────

export const missingLetterGenerator: Generator = {
  ...HINDI,
  section: "hindi-missing-letter",
  name: "Missing letter",
  nativeName: "छूटा अक्षर",
  description: "Write the missing swar or vyanjan in each row of the varnamala.",
  category: "puzzles",
  subject: "literacy",
  target: 30,
  combos: () => [
    ...range(1, 10).map((n) => ({ ageGroup: "4-5" as AgeGroup, theme: "letters", difficulty: "EASY" as const, variant: `swar:${n}` })),
    ...range(1, 20).map((n) => ({ ageGroup: "5-6" as AgeGroup, theme: "letters", difficulty: "MEDIUM" as const, variant: `vyanjan:${n}` })),
  ],
  spec: ({ variant }) => {
    const [kind, n] = variant.split(":") as ["swar" | "vyanjan", string];
    const seq = (kind === "swar" ? swarLetters() : simpleVyanjan()).map((l) => l.letter);
    const rand = rng(`hindi-missing|${variant}`);
    const isSwar = kind === "swar";
    return {
      title: `छूटा ${isSwar ? "स्वर" : "व्यंजन"} लिखो (${n})`,
      subtitle: `Missing Hindi ${isSwar ? "vowel" : "consonant"}, set ${n}`,
      slug: `hindi-missing-${kind}-${n}`,
      description: `Each row shows part of the ${isSwar ? "swar" : "vyanjan"} sequence with a gap. Write the letter that is missing.`,
      tags: ["hindi", "varnamala", isSwar ? "swar" : "vyanjan", "missing-letter"],
      skills: ["letter-recognition", "problem-solving", "letter-formation"],
      grades: isSwar ? ["4-5"] : ["5-6"],
      reviewLists: [kind],
      build: (paper) =>
        page(paper, `छूटा ${isSwar ? "स्वर" : "व्यंजन"} लिखो`, "Say the letters in order. Write the missing one in the box.", (doc, top) => {
          const cw = contentWidth(doc);
          const size = 50;
          const cell = (cw - 4 * 10) / 5;
          const h = rowHeight(size) + 26;
          const starts = shuffle(range(0, seq.length - 5), rand);
          let y = top + 8;
          for (const start of starts) {
            if (y + h > bottom(doc)) break;
            const gap = 1 + Math.floor(rand() * 3); // never the first letter
            seq.slice(start, start + 5).forEach((ch, i) => {
              const x = MARGIN + i * (cell + 10);
              doc.items.push({ type: "rect", x, y, w: cell, h: h - 14, radius: 10, stroke: i === gap ? INK.text : INK.ruling, width: i === gap ? 1.5 : 1 });
              const base = hindiLines(doc, x + 8, y + 8, cell - 16, size);
              if (i !== gap) deva(doc, ch, x + (cell - devaWidth(ch, size)) / 2, base, size, "model");
            });
            y += h;
          }
        }),
    };
  },
};
