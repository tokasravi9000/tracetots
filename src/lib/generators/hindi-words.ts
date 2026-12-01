import "server-only";
import { MARGIN, contentWidth } from "@/lib/sheets/blocks";
import { deva, devaWidth, hindiLines, label, practiceRowHi, rowHeight, sizeFor } from "@/lib/sheets/hindi-blocks";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { drawArt } from "@/lib/art/draw";
import { loadArt } from "@/lib/art/library";
import { hindi, matraList, numbers, swarLetters, vyanjanLetters, wordsFor, wordsForMatra, type HindiListKey, type Word } from "@/lib/hindi/data";
import { bottom, page, range, rng, shuffle } from "./common";
import { HINDI, artFor, picture, withArt } from "./hindi-common";
import { answerBox, artGroup, dot } from "./layout";
import type { AgeGroup, Generator } from "./types";

const GAP = 12;

/** A word row: picture on the left (if any), then the word solid + traced on 4-line guides. */
function wordRow(doc: SheetDoc, w: Word, y: number, size: number, opts: { meaning?: boolean } = {}) {
  const cw = contentWidth(doc);
  const h = rowHeight(size);
  const pic = Math.min(h, 70);
  picture(doc, w, MARGIN, y + (h - pic) / 2, pic);
  if (opts.meaning) label(doc, w.meaning, MARGIN + pic / 2, y + h + 4, 9.5, { color: INK.muted, align: "center" });
  practiceRowHi(doc, w.word, MARGIN + pic + 12, y, cw - pic - 12, size, { model: true, copies: 3 });
  return h;
}

// ───────── Matra practice ─────────

const MATRA_BASES = ["क", "म", "न", "स", "ब"];

export const matraGenerator: Generator = {
  ...HINDI,
  section: "hindi-matra",
  name: "Matra practice",
  nativeName: "मात्रा",
  description: "One matra per sheet: how it joins a letter (क + ा = का), then 4 to 6 words with that matra to read and trace.",
  category: "tracing",
  subject: "literacy",
  target: 60,
  combos: () =>
    matraList()
      .filter((m) => wordsForMatra(m.matra).length >= 4)
      .flatMap((m) => MATRA_BASES.map((b, i) => ({ ageGroup: "5-6" as AgeGroup, theme: "letters", difficulty: "MEDIUM" as const, variant: `${m.matra}:${i + 1}` }))),
  spec: ({ variant }) => {
    const [matra, set] = variant.split(":") as [string, string];
    const m = matraList().find((x) => x.matra === matra)!;
    const base = MATRA_BASES[Number(set) - 1]!;
    const words = shuffle(wordsForMatra(matra), rng(`hindi-matra|${variant}`)).slice(0, 5);
    return {
      title: `${m.nameHi} (${set})`,
      subtitle: `Hindi matra: ${m.name}, set ${set}`,
      slug: `hindi-matra-${m.name.replace(/[^a-z]+/gi, "-").toLowerCase()}-${set}`,
      description: `The ${m.name} (${m.nameHi}): ${base} + ${matra} = ${base + matra}. Then ${words.length} words with this matra to read and trace: ${words.map((w) => w.word).join(", ")}.`,
      tags: ["hindi", "matra", `matra-${m.vowel}`],
      skills: ["letter-recognition", "letter-formation"],
      grades: ["5-6"],
      reviewLists: ["matras", "words.byMatra"],
      build: (paper) =>
        page(paper, m.nameHi, `Read the words aloud. Trace each word. (${m.name})`, (doc, top) => {
          const cw = contentWidth(doc);
          // क + ा = का
          const big = 62;
          const base0 = hindiLines(doc, MARGIN, top + 4, cw, big);
          let x = MARGIN + 10;
          for (const [t, solid] of [[base, true], ["+", true], [`◌${matra}`, true], ["=", true], [base + matra, false]] as const) {
            x += deva(doc, t, x, base0, big, solid ? "model" : "trace") + 26;
          }
          let y = top + 4 + rowHeight(big) + 18;
          const size = sizeFor("5-6") * 0.85;
          for (const w of words) {
            if (y + rowHeight(size) > bottom(doc)) break;
            y += wordRow(doc, w, y, size, { meaning: true }) + GAP + 8;
          }
        }),
    };
  },
};

// ───────── Words without matra ─────────

export const wordsHiGenerator: Generator = {
  ...HINDI,
  section: "hindi-words",
  name: "Words without matra",
  nativeName: "बिना मात्रा के शब्द",
  description: "First Hindi words without matras (घर, कमल, नमक): read, look at the picture and trace.",
  category: "tracing",
  subject: "literacy",
  target: 50,
  combos: () =>
    (["2", "3"] as const).flatMap((len) => range(1, 25).map((n) => ({ ageGroup: "5-6" as AgeGroup, theme: "letters", difficulty: len === "2" ? ("EASY" as const) : ("MEDIUM" as const), variant: `${len}:${n}` }))),
  spec: ({ variant }) => {
    const [len, n] = variant.split(":") as ["2" | "3", string];
    const key: HindiListKey = len === "2" ? "words.noMatra2" : "words.noMatra3";
    const words = shuffle(hindi()[key].items, rng(`hindi-words|${variant}`)).slice(0, 5);
    const name = len === "2" ? "दो अक्षर वाले शब्द" : "तीन अक्षर वाले शब्द";
    return {
      title: `${name} (${n})`,
      subtitle: `${len === "2" ? "Two" : "Three"}-letter Hindi words without matra, set ${n}`,
      slug: `hindi-words-${len}-letter-${n}`,
      description: `Five ${len === "2" ? "two" : "three"}-letter Hindi words with no matras to read and trace: ${words.map((w) => w.word).join(", ")}.`,
      tags: ["hindi", "words", "no-matra"],
      skills: ["letter-recognition", "letter-formation"],
      grades: ["5-6"],
      reviewLists: [key],
      build: (paper) =>
        page(paper, name, "Read each word aloud. Trace it.", (doc, top) => {
          const size = sizeFor("5-6");
          let y = top + 6;
          for (const w of words) {
            if (y + rowHeight(size) > bottom(doc)) break;
            y += wordRow(doc, w, y, size, { meaning: true }) + GAP + 8;
          }
        }),
    };
  },
};

// ───────── Matching ─────────

/** Every distinct word with a picture, across all lists. */
function pictureWords() {
  const d = hindi();
  const all = [...Object.values(d["words.byLetter"].items).flat(), ...Object.values(d["words.byMatra"].items).flat(), ...d["words.noMatra2"].items, ...d["words.noMatra3"].items];
  const seen = new Set<string>();
  return withArt(all).filter((w) => !seen.has(w.word) && !seen.has(w.art!) && seen.add(w.word) && seen.add(w.art!));
}

export const matchingHiGenerator: Generator = {
  ...HINDI,
  section: "hindi-matching",
  name: "Match picture and word",
  nativeName: "मिलान करो",
  description: "Draw a line from each picture to its Hindi word, or from each letter to a picture that starts with it.",
  category: "puzzles",
  subject: "literacy",
  target: 50,
  combos: () =>
    (["word", "letter"] as const).flatMap((kind) => range(1, 25).map((n) => ({ ageGroup: (kind === "letter" ? "4-5" : "5-6") as AgeGroup, theme: "letters", difficulty: "EASY" as const, variant: `${kind}:${n}` }))),
  spec: ({ variant }) => {
    const [kind, n] = variant.split(":") as ["word" | "letter", string];
    const rand = rng(`hindi-matching|${variant}`);
    // Left: pictures. Right: words (or first letters), shuffled.
    const pairs =
      kind === "word"
        ? shuffle(pictureWords(), rand).slice(0, 5).map((w) => ({ w, right: w.word }))
        : shuffle(
            [...swarLetters(), ...vyanjanLetters()].flatMap((l) => withArt(wordsFor(l.letter)).slice(0, 1).map((w) => ({ w, right: l.letter }))),
            rand,
          )
            .filter((p, i, a) => a.findIndex((q) => q.right === p.right) === i)
            .slice(0, 5);
    const rights = shuffle(pairs.map((p) => p.right), rand);
    return {
      title: kind === "word" ? `चित्र और शब्द मिलाओ (${n})` : `अक्षर और चित्र मिलाओ (${n})`,
      subtitle: kind === "word" ? `Match the picture to the Hindi word, set ${n}` : `Match the Hindi letter to the picture, set ${n}`,
      slug: `hindi-match-${kind}-${n}`,
      description: kind === "word" ? `Five pictures and five Hindi words: ${pairs.map((p) => p.w.word).join(", ")}. Draw a line to join each pair.` : `Five pictures and the Hindi letters they start with. Draw a line to join each pair.`,
      tags: ["hindi", "matching", kind === "word" ? "words" : "varnamala"],
      skills: ["letter-recognition", "problem-solving"],
      grades: kind === "word" ? ["5-6"] : ["4-5", "5-6"],
      reviewLists: kind === "word" ? ["words.byLetter", "words.byMatra", "words.noMatra2", "words.noMatra3"] : ["swar", "vyanjan", "words.byLetter"],
      build: (paper) =>
        page(paper, kind === "word" ? "चित्र और शब्द मिलाओ" : "अक्षर और चित्र मिलाओ", "Draw a line from each picture to the right " + (kind === "word" ? "word." : "letter."), (doc, top) => {
          const cw = contentWidth(doc);
          const rowH = (bottom(doc) - top - 10) / pairs.length;
          const pic = Math.min(rowH - 14, 96);
          const size = kind === "word" ? 40 : 58;
          pairs.forEach((p, i) => {
            const cy = top + 6 + i * rowH + rowH / 2;
            picture(doc, p.w, MARGIN + 6, cy - pic / 2, pic);
            dot(doc, MARGIN + pic + 24, cy, 5);
            const r = rights[i]!;
            const w = devaWidth(r, size);
            deva(doc, r, MARGIN + cw - w - 6, cy + size * 0.32, size, "model");
            dot(doc, MARGIN + cw - w - 26, cy, 5);
          });
        }),
    };
  },
};

// ───────── Hindi numbers ─────────

export const numbersHiGenerator: Generator = {
  ...HINDI,
  section: "hindi-numbers",
  name: "Hindi numbers",
  nativeName: "हिंदी अंक",
  description: "Hindi numerals १ to २० to trace, number names एक to सौ, and count-and-write sheets.",
  category: "counting",
  subject: "numeracy",
  target: 60,
  combos: () => [
    ...range(1, 20).map((n) => ({ ageGroup: (n <= 10 ? "3-4" : "4-5") as AgeGroup, theme: "numbers", difficulty: "EASY" as const, variant: `trace:${n}` })),
    ...range(0, 19).map((i) => ({ ageGroup: "5-6" as AgeGroup, theme: "numbers", difficulty: "MEDIUM" as const, variant: `names:${i * 5 + 1}` })),
    ...range(1, 20).map((n) => ({ ageGroup: "4-5" as AgeGroup, theme: "numbers", difficulty: "EASY" as const, variant: `count:${n}` })),
  ],
  spec: ({ variant, ageGroup }) => {
    const [kind, v] = variant.split(":") as ["trace" | "names" | "count", string];
    const num = Number(v);
    const list = numbers();
    if (kind === "trace") {
      const x = list[num - 1]!;
      return {
        title: `अंक ${x.numeral} – ${x.name}`,
        subtitle: `Hindi number ${num} tracing`,
        slug: `hindi-number-${num}-trace`,
        description: `Trace the Hindi numeral ${x.numeral} (${num}) and its name ${x.name}, then count ${num} ${num === 1 ? "dot" : "dots"}.`,
        tags: ["hindi", "hindi-numbers", `number-${num}`],
        skills: ["number-formation", "number-recognition", "counting"],
        grades: num <= 10 ? ["3-4", "4-5"] : ["4-5"],
        reviewLists: ["numbers"],
        build: (paper) =>
          page(paper, `अंक ${x.numeral}  ·  ${x.name}  (${num})`, "Trace the number. Then colour the dots and count them.", (doc, top) => {
            const cw = contentWidth(doc);
            const size = sizeFor(ageGroup === "3-4" ? "3-4" : "4-5");
            let y = top + 4;
            y += practiceRowHi(doc, x.numeral, MARGIN, y, cw, size, { model: true }) + GAP;
            const ws = sizeFor("5-6");
            if (y + rowHeight(ws) <= bottom(doc) - 70) y += practiceRowHi(doc, x.name, MARGIN, y, cw, ws, { model: true }) + GAP;
            // Dots to count, in rows of five.
            const r = 11;
            for (let i = 0; i < num; i++) doc.items.push({ type: "circle", cx: MARGIN + 20 + (i % 10) * 30 + (i % 10 >= 5 ? 14 : 0), cy: y + 18 + Math.floor(i / 10) * 30, r, stroke: INK.text, width: 1.4 });
          }),
      };
    }
    if (kind === "names") {
      const items = list.slice(num - 1, num + 4);
      const label5 = `${items[0]!.numeral}–${items.at(-1)!.numeral}`;
      return {
        title: `अंकों के नाम ${label5}`,
        subtitle: `Hindi number names ${num} to ${num + 4}`,
        slug: `hindi-number-names-${num}-${num + 4}`,
        description: `Read and trace the Hindi number names for ${num} to ${num + 4}: ${items.map((i) => `${i.numeral} ${i.name}`).join(", ")}.`,
        tags: ["hindi", "hindi-numbers", "number-names"],
        skills: ["number-recognition", "letter-formation"],
        grades: ["5-6"],
        reviewLists: ["numbers"],
        build: (paper) =>
          page(paper, `अंकों के नाम  ${label5}`, "Read the number and its name. Trace the name.", (doc, top) => {
            const cw = contentWidth(doc);
            // Fit the widest numeral (१००) in its own column and the longest name (निन्यानवे)
            // as a model plus at least one tracing copy (more where they fit), so nothing overlaps or gets cut off.
            const gap = (sz: number) => Math.max(sz * 0.28, 10);
            const layout = (sz: number) => {
              const col = Math.max(...items.map((it) => devaWidth(it.numeral, sz))) + 22;
              const longest = Math.max(...items.map((it) => devaWidth(it.name, sz)));
              return { col, fits: col + 12 + 2 * longest + gap(sz) + 8 <= cw };
            };
            let size = sizeFor("5-6") * 0.9;
            while (size > 24 && !layout(size).fits) size -= 1;
            const { col } = layout(size);
            let y = top + 6;
            for (const it of items) {
              if (y + rowHeight(size) > bottom(doc)) break;
              const base = hindiLines(doc, MARGIN, y, col - 8, size);
              deva(doc, it.numeral, MARGIN + (col - 8 - devaWidth(it.numeral, size)) / 2, base, size, "model");
              label(doc, String(it.n), MARGIN + (col - 8) / 2, y + rowHeight(size) + 8, 9.5, { color: INK.muted, align: "center" });
              practiceRowHi(doc, it.name, MARGIN + col + 4, y, cw - col - 4, size, { model: true, copies: 3 });
              y += rowHeight(size) + GAP + 10;
            }
          }),
      };
    }
    // count and write
    const rand = rng(`hindi-count|${num}`);
    const arts = shuffle(loadArt().filter((a) => a.vector), rand).slice(0, 6);
    const counts = arts.map(() => 1 + Math.floor(rand() * 10));
    return {
      title: `गिनो और लिखो (${num})`,
      subtitle: `Count and write in Hindi numerals, set ${num}`,
      slug: `hindi-count-and-write-${num}`,
      description: "Count the pictures in each box and write the number in Hindi numerals (१ to १०).",
      tags: ["hindi", "hindi-numbers", "counting"],
      skills: ["counting", "number-formation"],
      grades: ["4-5", "5-6"],
      reviewLists: ["numbers"],
      build: (paper) =>
        page(paper, "गिनो और लिखो", "Count the pictures. Write the number in Hindi (१, २, ३ …).", (doc, top) => {
          const cw = contentWidth(doc);
          // Numeral key at the top: १ to १०.
          // Each cell: the Hindi numeral with its English number underneath (१ / 1 … १० / 10).
          list.slice(0, 10).forEach((x, i) => {
            const cx = MARGIN + (i + 0.5) * (cw / 10);
            label(doc, x.numeral, cx, top + 18, 17, { bold: true, align: "center" });
            label(doc, String(x.n), cx, top + 31, 9, { color: INK.muted, align: "center" });
          });
          const rowH = (bottom(doc) - top - 44) / 6;
          arts.forEach((a, i) => {
            const y = top + 40 + i * rowH;
            doc.items.push({ type: "rect", x: MARGIN, y, w: cw, h: rowH - 10, radius: 10, stroke: INK.ruling, width: 1 });
            artGroup(doc, a, counts[i]!, MARGIN + 12, y + (rowH - 10) / 2, Math.min(34, (rowH - 26) / 2), 5);
            answerBox(doc, MARGIN + cw - 82, y + (rowH - 10) / 2 - 32, 64);
          });
        }),
    };
  },
};

// ───────── Colouring with Hindi word ─────────

/** One sheet per picture that has a Hindi word (the first word that uses it). */
function colouringWords() {
  const d = hindi();
  const all = [...Object.values(d["words.byLetter"].items).flat(), ...Object.values(d["words.byMatra"].items).flat(), ...d["words.noMatra2"].items, ...d["words.noMatra3"].items];
  const seen = new Set<string>();
  return withArt(all).filter((w) => !seen.has(w.art!) && seen.add(w.art!));
}

export const colouringHiGenerator: Generator = {
  ...HINDI,
  section: "hindi-colouring",
  name: "Colouring with Hindi words",
  nativeName: "रंग भरो",
  description: "A big picture to colour with its Hindi word to read and trace.",
  category: "drawing",
  subject: "art-motor",
  target: 50,
  combos: () => colouringWords().map((w) => ({ ageGroup: "3-4" as AgeGroup, theme: artFor(w)!.theme, difficulty: "EASY" as const, variant: w.word })),
  spec: ({ variant }) => {
    const w = colouringWords().find((x) => x.word === variant)!;
    const art = artFor(w)!;
    return {
      title: `${w.word} में रंग भरो`,
      subtitle: `Colour the ${w.meaning} (Hindi: ${w.word})`,
      slug: `hindi-colouring-${art.name}`,
      description: `A big ${w.meaning} to colour, with the Hindi word ${w.word} to read and trace.`,
      tags: ["hindi", "colouring-page", art.theme],
      skills: ["colours", "pencil-control", "letter-recognition"],
      grades: ["3-4", "4-5"],
      reviewLists: [...new Set(listsWith(w))],
      build: (paper) =>
        page(paper, `${w.word} में रंग भरो`, `Colour the ${w.meaning}. Then trace the word ${w.word}.`, (doc, top) => {
          const cw = contentWidth(doc);
          const size = sizeFor("4-5");
          const wordH = rowHeight(size) + 24;
          const s = Math.min(cw, bottom(doc) - top - wordH - 10);
          drawArt(doc, art, MARGIN + (cw - s) / 2, top + 4, s, { width: 4 });
          practiceRowHi(doc, w.word, MARGIN, bottom(doc) - rowHeight(size), cw, size, { model: true, copies: 3 });
        }),
    };
  },
};

function listsWith(w: Word): HindiListKey[] {
  const d = hindi();
  const keys: HindiListKey[] = [];
  if (Object.values(d["words.byLetter"].items).flat().some((x) => x.word === w.word)) keys.push("words.byLetter");
  if (Object.values(d["words.byMatra"].items).flat().some((x) => x.word === w.word)) keys.push("words.byMatra");
  if (d["words.noMatra2"].items.some((x) => x.word === w.word)) keys.push("words.noMatra2");
  if (d["words.noMatra3"].items.some((x) => x.word === w.word)) keys.push("words.noMatra3");
  return keys;
}


