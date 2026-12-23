import "server-only";
import { MARGIN, contentWidth, handwritingLines, practiceRow, strokeText, strokeTextWidth } from "@/lib/sheets/blocks";
import { hasGlyph } from "@/lib/sheets/glyphs";
import type { Pattern } from "@/lib/sheets/templates";
import type { SheetDoc } from "@/lib/sheets/doc";
import { drawArt } from "@/lib/art/draw";
import { artByTheme, type Art } from "@/lib/art/library";
import { DIFFICULTY_LABEL, bottom, makeGenerate, page, range, rng, shuffle } from "./common";
import { panel } from "./layout";
import { TYPES as LINE_TYPES, lineRows } from "./prewriting";
import type { AgeGroup, Difficulty, GenerateInput, Generator } from "./types";

/**
 * Christmas tracing: words with a picture, "Merry Christmas", picture word lists and
 * pre-writing lines between Christmas pictures. Pictures come from public/art/christmas.
 * Christmas colouring, colour by number, dot-to-dot, counting and sums come from the
 * everyday sections (they make "christmas" theme sets); every one is tagged "christmas".
 */

const THEME = "christmas";
const WORD_CAP = 54;
const LIST_CAP = 40;
/** Smallest letters we accept for a word row (anything smaller is too fiddly for ages 4–6). */
const MIN_CAP = 30;
const PHRASES = ["Merry Christmas", "Happy Christmas"];
const LIST_SETS = 4;
const LIST_ROWS = 4;

type Mode = "trace" | "trace-write";

const christmasArt = () => artByTheme(THEME).filter((a) => a.vector);
const traceable = (word: string) => [...word].every(hasGlyph);

/** Biggest cap height (up to `max`) at which `word` fits in `width`. */
export function capToFit(word: string, width: number, max: number) {
  return Math.min(max, Math.floor(width / strokeTextWidth(word, 1)));
}

/** Pictures whose word can be traced at a comfortable size on both paper sizes (Letter is the narrower). */
function wordArt() {
  return christmasArt().filter(
    (a) => traceable(a.word) && capToFit(a.word, 612 - MARGIN * 2 - 16, WORD_CAP) >= MIN_CAP,
  );
}

function listArt() {
  return wordArt().filter((a) => capToFit(a.word, 612 - MARGIN * 2 - 140, LIST_CAP) >= MIN_CAP - 2);
}

const modeTitle = (mode: Mode, what: string) => (mode === "trace" ? `Trace ${what}` : `Trace and write ${what}`);

// ───────── Layouts ─────────

/**
 * Rows of a word or phrase, spread down the rest of the page: a solid model first, then dashed
 * copies. "trace-write" swaps every other dashed row for empty lines to write on.
 */
function wordRows(doc: SheetDoc, word: string, y: number, mode: Mode, maxCap: number) {
  const cap = capToFit(word, contentWidth(doc) - 16, maxCap);
  const rowH = cap * 1.4; // top line to descender
  const rows = Math.max(1, Math.floor((bottom(doc) - y - rowH) / (rowH + 20)) + 1);
  const step = rows > 1 ? (bottom(doc) - y - rowH) / (rows - 1) : 0;
  for (let r = 0; r < rows; r++) {
    const top = y + r * step;
    if (mode === "trace-write" && r > 0 && r % 2 === 0) handwritingLines(doc, MARGIN, top, contentWidth(doc), cap);
    else practiceRow(doc, word, top, cap, { model: r === 0 });
  }
}

function wordSheet(doc: SheetDoc, top: number, art: Art, mode: Mode) {
  const size = 170;
  drawArt(doc, art, MARGIN + (contentWidth(doc) - size) / 2, top + 4, size, { width: 4 });
  wordRows(doc, art.word, top + size + 26, mode, WORD_CAP);
}

function phraseSheet(doc: SheetDoc, top: number, phrase: string, mode: Mode) {
  const pics = shuffle(christmasArt(), rng(`phrase${phrase}`)).slice(0, 3);
  const size = 96;
  const gap = (contentWidth(doc) - size * pics.length) / (pics.length + 1);
  pics.forEach((a, i) => drawArt(doc, a, MARGIN + gap + i * (size + gap), top + 4, size, { width: 3 }));
  wordRows(doc, phrase, top + size + 30, mode, 48);
}

/** A picture on the left of each row; on the right the word to trace and an empty line to write it. */
function listSheet(doc: SheetDoc, top: number, words: Art[]) {
  const rowH = (bottom(doc) - top) / words.length;
  const pic = Math.min(110, rowH - 28);
  const x = MARGIN + pic + 30;
  const width = doc.width - MARGIN - x - 12;
  words.forEach((art, i) => {
    const y = top + i * rowH;
    panel(doc, MARGIN, y + 6, contentWidth(doc), rowH - 12);
    drawArt(doc, art, MARGIN + 12, y + (rowH - pic) / 2, pic, { width: 3 });
    const cap = capToFit(art.word, width - 16, LIST_CAP);
    const line1 = y + (rowH - (cap * 1.4 * 2 + 18)) / 2;
    handwritingLines(doc, x, line1, width, cap);
    strokeText(doc, art.word, x + 8, line1, cap, "trace", { arrows: true });
    handwritingLines(doc, x, line1 + cap * 1.4 + 18, width, cap);
  });
}

/** The pictures on word list `set` (1-based): every picture appears before any repeats. */
export function listWords(set: number): Art[] {
  const all = shuffle(listArt(), rng("christmas-word-lists"));
  return range(0, LIST_ROWS - 1).map((i) => all[((set - 1) * LIST_ROWS + i) % all.length]!);
}

// ───────── Generator ─────────

const input = (ageGroup: AgeGroup, difficulty: Difficulty, variant: string): GenerateInput => ({
  ageGroup,
  theme: THEME,
  difficulty,
  variant,
});

export const christmasTracingGenerator: Generator = {
  section: "christmas-tracing",
  name: "Christmas tracing",
  description:
    "Christmas words and pictures to trace: snowman, bell, reindeer, “Merry Christmas” and festive pre-writing lines.",
  category: "tracing",
  subject: "literacy",
  target: 50,
  combos: () => [
    ...(["trace", "trace-write"] as Mode[]).flatMap((mode) =>
      wordArt().map((a) =>
        input(mode === "trace" ? "4-5" : "5-6", mode === "trace" ? "EASY" : "MEDIUM", `word:${a.name}:${mode}`),
      ),
    ),
    ...(["trace", "trace-write"] as Mode[]).flatMap((mode) =>
      PHRASES.map((p) =>
        input(mode === "trace" ? "4-5" : "5-6", mode === "trace" ? "EASY" : "MEDIUM", `phrase:${p}:${mode}`),
      ),
    ),
    ...range(1, LIST_SETS).map((set) => input("5-6", "MEDIUM", `list:${set}`)),
    ...LINE_TYPES.flatMap((t) => (["EASY", "MEDIUM"] as Difficulty[]).map((d) => input("3-4", d, `lines:${t.kind}`))),
  ],
  spec: ({ variant, difficulty }) => {
    const [kind, a, b] = variant.split(":") as [string, string, string | undefined];
    const tags = ["christmas", "festival"];

    if (kind === "word") {
      const art = christmasArt().find((x) => x.name === a)!;
      const mode = b as Mode;
      const title = modeTitle(mode, `the word ${art.word}`);
      return {
        title,
        slug: `christmas-${mode}-word-${art.name}`,
        description: `A big ${art.word} picture to colour and the word “${art.word}” to trace${mode === "trace-write" ? ", with empty lines to write it on their own" : ""}. Start at the green dots.`,
        tags: [...tags, "word-tracing", art.name],
        skills: ["letter-formation", "pencil-control"],
        grades: mode === "trace" ? ["4-5", "5-6"] : ["5-6"],
        build: (paper) =>
          page(
            paper,
            title,
            mode === "trace"
              ? "Trace the word. Then colour the picture."
              : "Trace the word, then write it on the empty lines.",
            (doc, top) => wordSheet(doc, top, art, mode),
          ),
      };
    }

    if (kind === "phrase") {
      const mode = b as Mode;
      const title = modeTitle(mode, `“${a}”`);
      return {
        title,
        slug: `christmas-${mode}-${a.toLowerCase().replace(/\s+/g, "-")}`,
        description: `“${a}” to trace in big, clear letters${mode === "trace-write" ? ", with empty lines to write it" : ""}. Lovely for a first Christmas card.`,
        tags: [...tags, "word-tracing", "christmas-card"],
        skills: ["letter-formation", "pencil-control"],
        grades: mode === "trace" ? ["4-5", "5-6"] : ["5-6"],
        build: (paper) =>
          page(
            paper,
            title,
            mode === "trace"
              ? "Start at the green dot and trace each letter."
              : "Trace the words, then write them on the empty lines.",
            (doc, top) => phraseSheet(doc, top, a, mode),
          ),
      };
    }

    if (kind === "list") {
      const set = Number(a);
      const words = listWords(set);
      return {
        title: `Christmas words to trace and write (set ${set})`,
        slug: `christmas-words-trace-and-write-set-${set}`,
        description: `Say each picture’s name, trace the word, then write it: ${words.map((w) => w.word).join(", ")}.`,
        tags: [...tags, "word-tracing", ...words.map((w) => w.name)],
        skills: ["letter-formation", "letter-recognition"],
        grades: ["5-6"],
        build: (paper) =>
          page(paper, "Christmas words", "Trace each word. Then write it on the line below.", (doc, top) =>
            listSheet(doc, top, words),
          ),
      };
    }

    // lines
    const type = LINE_TYPES.find((t) => t.kind === a)!;
    const title = `Christmas ${type.name.toLowerCase()} (${DIFFICULTY_LABEL[difficulty]})`;
    return {
      title,
      slug: `christmas-pre-writing-${a}-${difficulty.toLowerCase()}`,
      description: `${type.name} to trace from one Christmas picture to another. ${difficulty === "EASY" ? "Big, wide rows for first pencil practice." : "More rows, a little smaller."}`,
      tags: [...tags, "pre-writing", a],
      skills: ["pencil-control"],
      grades: difficulty === "EASY" ? ["3-4"] : ["3-4", "4-5"],
      build: (paper) =>
        page(paper, title, type.instruction, (doc, top) =>
          lineRows(
            doc,
            top,
            a as Pattern,
            difficulty,
            shuffle(christmasArt(), rng(`christmas-lines${a}${difficulty}`)),
          ),
        ),
    };
  },
};

export const generateChristmasTracing = makeGenerate(christmasTracingGenerator);
