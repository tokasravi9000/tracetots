import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { strokeText, strokeTextWidth, handwritingLines } from "@/lib/sheets/blocks";
import { bottom, page, rng, shuffle, themeArt } from "../common";
import type { AgeGroup, Generator } from "../types";
import { SAFE, drawArt, text } from "./kit";
import { FEELINGS, LIFE_SKILLS, SEQUENCES, drawPic } from "./pictures";

const X0 = SAFE + 8;
const x1 = (doc: SheetDoc) => doc.width - SAFE - 8;

/** Numbered/labelled picture panels in a grid. */
function panels(doc: SheetDoc, top: number, bottomY: number, items: { draw?: (x: number, y: number, s: number) => void; label?: string; box?: boolean }[], cols: number) {
  const rows = Math.ceil(items.length / cols);
  const cw = (x1(doc) - X0) / cols;
  const ch = (bottomY - top) / rows;
  items.forEach((it, i) => {
    const x = X0 + (i % cols) * cw;
    const y = top + Math.floor(i / cols) * ch;
    doc.items.push({ type: "rect", x: x + 5, y: y + 5, w: cw - 10, h: ch - 10, radius: 12, stroke: INK.outline, width: 1.6 });
    const size = Math.min(cw - 40, ch - (it.label || it.box ? 74 : 30));
    it.draw?.(x + (cw - size) / 2, y + 16, size);
    if (it.label) text(doc, it.label, x + cw / 2, y + ch - 22, 13, { align: "center" });
    if (it.box) doc.items.push({ type: "rect", x: x + cw / 2 - 20, y: y + ch - 56, w: 40, h: 40, radius: 8, stroke: INK.muted, width: 1.4 });
  });
}

// ───────── 9. Sequencing and patterns ─────────

const FORMAT_COPY: Record<string, { title: (t: string) => string; how: string; ages: AgeGroup[] }> = {
  "first-next-last": { title: (t) => `First, next, last: ${t}`, how: "Look at the pictures. Write 1 for first, 2 for next and 3 for last.", ages: ["4-5"] },
  "number-4": { title: (t) => `What happens next? ${t}`, how: "Write 1, 2, 3, 4 to put the story in order.", ages: ["5-6"] },
  "draw-last": { title: (t) => `Draw what happens last: ${t}`, how: "Look at what happens first and next. Draw what happens last.", ages: ["4-5", "5-6"] },
};

function drawSequence(doc: SheetDoc, top: number, format: string, key: string, seed: string) {
  const story = SEQUENCES.find((s) => s.key === key)!;
  const end = bottom(doc);
  if (format === "draw-last") {
    const steps = [story.steps[0]!, story.steps[Math.floor(story.steps.length / 2)]!];
    panels(
      doc,
      top,
      end,
      [
        ...steps.map((s, i) => ({ draw: (x: number, y: number, z: number) => drawPic(doc, s.pic, x, y, z), label: `${i === 0 ? "First" : "Next"}: ${s.caption}` })),
        { label: "Last: what happens?" },
      ],
      3,
    );
    return;
  }
  const steps = format === "first-next-last" ? [story.steps[0]!, story.steps[Math.floor(story.steps.length / 2)]!, story.steps.at(-1)!] : story.steps.slice(0, 4);
  const mixed = shuffle(steps, rng(seed));
  // Make sure it isn't already in order.
  if (mixed.every((s, i) => s === steps[i])) mixed.reverse();
  panels(doc, top, end, mixed.map((s) => ({ draw: (x: number, y: number, z: number) => drawPic(doc, s.pic, x, y, z), box: true })), format === "first-next-last" ? 3 : 2);
}

/** Picture patterns (AB, AAB, ABC): continue the row by drawing or colouring. */
function drawPicturePattern(doc: SheetDoc, top: number, theme: string, kind: string, seed: string) {
  const art = shuffle(themeArt(theme), rng(seed)).slice(0, 3);
  const unit = kind === "ab" ? [0, 1] : kind === "aab" ? [0, 0, 1] : [0, 1, 2];
  const rows = 4;
  const end = bottom(doc);
  const rh = (end - top) / rows;
  const n = 6;
  const cell = Math.min((x1(doc) - X0) / n, rh * 0.8);
  for (let r = 0; r < rows; r++) {
    const y = top + r * rh + (rh - cell) / 2;
    const shift = r % unit.length;
    for (let i = 0; i < n; i++) {
      const x = X0 + i * ((x1(doc) - X0) / n) + ((x1(doc) - X0) / n - cell) / 2;
      if (i < n - 2) drawArt(doc, art[unit[(i + shift) % unit.length]!]!, x + cell * 0.08, y + cell * 0.08, cell * 0.84, { width: 1.8 });
      else doc.items.push({ type: "rect", x, y, w: cell, h: cell, radius: 10, stroke: INK.muted, width: 1.4, dash: [5, 4] });
    }
  }
}

const SEQ_COMBOS = [
  ...SEQUENCES.flatMap((s) => Object.entries(FORMAT_COPY).flatMap(([format, f]) => f.ages.map((ageGroup) => ({ ageGroup, theme: s.key, difficulty: ageGroup === "5-6" ? ("HARD" as const) : ("MEDIUM" as const), variant: format })))),
  ...["animals", "fruits", "vehicles", "nature"].flatMap((theme) => ["ab", "aab", "abc"].map((k) => ({ ageGroup: (k === "ab" ? "4-5" : "5-6") as AgeGroup, theme, difficulty: k === "ab" ? ("MEDIUM" as const) : ("HARD" as const), variant: `pattern-${k}` }))),
];

export const sequencingGenerator: Generator = {
  section: "sequencing",
  name: "Sequencing and patterns",
  description: "First, next, last picture stories, putting steps in order, and picture patterns to continue.",
  category: "skills",
  subject: "life-skills",
  target: SEQ_COMBOS.length,
  combos: () => SEQ_COMBOS,
  spec: ({ ageGroup, theme, variant }) => {
    if (variant.startsWith("pattern-")) {
      const k = variant.slice(8);
      const title = `Picture patterns ${k.toUpperCase()}: ${theme}`;
      return {
        title,
        slug: `sequencing-pattern-${k}-${theme}-age-${ageGroup}`,
        description: `Say each row out loud, find the pattern (${k.toUpperCase().split("").join(" ")}), then draw what comes next in the empty boxes.`,
        tags: ["patterns", "sequencing", theme],
        skills: ["patterns", "sequencing"],
        grades: [ageGroup],
        build: (paper) => page(paper, title, "What comes next? Draw it in the empty boxes.", (doc, top) => drawPicturePattern(doc, top, theme, k, `${theme}${k}${ageGroup}`)),
      };
    }
    const story = SEQUENCES.find((s) => s.key === theme)!;
    const f = FORMAT_COPY[variant]!;
    const title = f.title(story.title.toLowerCase());
    return {
      title,
      slug: `sequencing-${variant}-${theme}-age-${ageGroup}`,
      description: `${f.how} A short picture story about ${story.title.toLowerCase()}: good for talking about first, next and last.`,
      tags: ["sequencing", "first-next-last", theme],
      skills: ["sequencing", "problem-solving"],
      grades: [ageGroup],
      build: (paper) => page(paper, title, f.how, (doc, top) => drawSequence(doc, top, variant, theme, `${theme}${variant}${ageGroup}`)),
    };
  },
};

// ───────── 10. Emotions and life skills ─────────

function drawFeeling(doc: SheetDoc, top: number, key: string) {
  const f = FEELINGS.find((x) => x.key === key)!;
  const cx = doc.width / 2;
  const size = 210;
  drawPic(doc, f.pic, cx - size / 2, top + 6, size, 5);
  const cap = 46;
  const y = top + size + 30;
  handwritingLines(doc, X0, y, x1(doc) - X0, cap);
  const w = strokeTextWidth(f.word, cap);
  strokeText(doc, f.word, X0 + 10, y, cap, "model");
  strokeText(doc, f.word, X0 + 30 + w, y, cap, "trace", { arrows: true });
  if (X0 + 50 + w * 3 < x1(doc)) strokeText(doc, f.word, X0 + 50 + w * 2, y, cap, "trace");
  text(doc, f.prompt, cx, y + cap + 40, 15, { align: "center" });
  const boxTop = y + cap + 58;
  doc.items.push({ type: "rect", x: X0, y: boxTop, w: x1(doc) - X0, h: bottom(doc) - boxTop, radius: 12, stroke: INK.muted, width: 1.4 });
  text(doc, `Draw a time you felt ${f.word}.`, X0 + 14, boxTop + 22, 12.5, { color: INK.muted });
}

function drawFeelingsChoice(doc: SheetDoc, top: number, seed: string) {
  const faces = shuffle(FEELINGS, rng(seed)).slice(0, 6);
  panels(doc, top, bottom(doc) - 60, faces.map((f) => ({ draw: (x: number, y: number, s: number) => drawPic(doc, f.pic, x, y, s), label: f.word })), 3);
  text(doc, "Talk about each face. When did you feel like this?", doc.width / 2, bottom(doc) - 20, 14, { align: "center" });
}

function drawRoutine(doc: SheetDoc, top: number, key: string, format: string, seed: string) {
  const r = LIFE_SKILLS.find((x) => x.key === key)!;
  const steps = format === "order" ? (() => {
    const m = shuffle(r.steps, rng(seed));
    return m.every((s, i) => s === r.steps[i]) ? [...m].reverse() : m;
  })() : r.steps;
  panels(
    doc,
    top,
    bottom(doc),
    steps.map((s, i) => ({ draw: (x: number, y: number, z: number) => drawPic(doc, s.pic, x, y, z), label: format === "order" ? undefined : `${i + 1}. ${s.caption}`, box: format === "order" })),
    steps.length === 5 ? 3 : 2,
  );
}

const LIFE_COMBOS = [
  ...FEELINGS.flatMap((f) => (["4-5", "5-6"] as AgeGroup[]).map((ageGroup) => ({ ageGroup, theme: f.key, difficulty: "MEDIUM" as const, variant: "name-the-feeling" }))),
  ...(["3-4", "4-5"] as AgeGroup[]).map((ageGroup) => ({ ageGroup, theme: "faces", difficulty: "EASY" as const, variant: "feelings-faces" })),
  ...LIFE_SKILLS.flatMap((r) => [
    { ageGroup: "4-5" as AgeGroup, theme: r.key, difficulty: "MEDIUM" as const, variant: "steps" },
    { ageGroup: "5-6" as AgeGroup, theme: r.key, difficulty: "HARD" as const, variant: "steps" },
    { ageGroup: "5-6" as AgeGroup, theme: r.key, difficulty: "HARD" as const, variant: "order" },
  ]),
];

export const lifeSkillsGenerator: Generator = {
  section: "emotions-life-skills",
  name: "Emotions and life skills",
  description: "Name the feeling, talk about faces, and simple everyday routines step by step: brushing teeth, washing hands, getting dressed, tidying up.",
  category: "skills",
  subject: "life-skills",
  target: LIFE_COMBOS.length,
  combos: () => LIFE_COMBOS,
  spec: ({ ageGroup, theme, variant }) => {
    if (variant === "name-the-feeling") {
      const f = FEELINGS.find((x) => x.key === theme)!;
      const title = `Name the feeling: ${f.word}`;
      return {
        title,
        slug: `feelings-${theme}-age-${ageGroup}`,
        description: `A big ${f.word} face to talk about, the word "${f.word}" to trace, and a box to draw a time you felt ${f.word}.`,
        tags: ["feelings", "emotions", theme],
        skills: ["feelings", "letter-formation"],
        grades: [ageGroup],
        build: (paper) => page(paper, title, "Look at the face. Trace the word. Then draw.", (doc, top) => drawFeeling(doc, top, theme)),
      };
    }
    if (variant === "feelings-faces") {
      const title = "Feelings faces: how do they feel?";
      return {
        title,
        slug: `feelings-faces-age-${ageGroup}`,
        description: "Six friendly faces: happy, sad, angry, surprised and more. Name each feeling and talk about when you feel that way.",
        tags: ["feelings", "emotions"],
        skills: ["feelings"],
        grades: [ageGroup],
        build: (paper) => page(paper, title, "Point to each face and say the feeling.", (doc, top) => drawFeelingsChoice(doc, top, `faces${ageGroup}`)),
      };
    }
    const r = LIFE_SKILLS.find((x) => x.key === theme)!;
    const title = variant === "order" ? `${r.title}: what's the right order?` : `${r.title}: step by step`;
    const how = variant === "order" ? "Write 1, 2, 3… in the boxes to put the steps in order." : "Read each step together. Can you do them all by yourself?";
    return {
      title,
      slug: `life-skills-${theme}-${variant}-age-${ageGroup}`,
      description: `${r.title} in simple picture steps. ${how}`,
      tags: ["life-skills", "routines", theme],
      skills: ["life-skills", "sequencing"],
      grades: [ageGroup],
      build: (paper) => page(paper, title, how, (doc, top) => drawRoutine(doc, top, theme, variant, `${theme}${variant}${ageGroup}`)),
    };
  },
};
