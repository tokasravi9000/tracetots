import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { loadArt, type Art } from "@/lib/art/library";
import { COLOUR_HEX } from "../colouring";
import { capitalize, page, rng, shuffle, themeArt } from "../common";
import type { AgeGroup, Generator } from "../types";
import { CUT_SAFE, FOOT, SAFETY_NOTE, checkCuttingSheet, cutPath, drawArt, drawArtColoured, drawShadow, mainColour, roundRectPath, safetyFooter, scissorsAtStart, text } from "./kit";
import { LIFE_SKILLS, SEQUENCES, drawPic, type Pic } from "./pictures";

/** Cut and paste: sort (category, size, colour), match the shadow, put a story in order. */
type Piece = { draw: (doc: SheetDoc, x: number, y: number, s: number) => void };

const PAIRS: [string, string][] = [["animals", "fruits"], ["vehicles", "animals"], ["fruits", "vegetables"], ["home", "nature"], ["vehicles", "fruits"], ["nature", "animals"]];
const COLOUR_SETS: string[][] = [["red", "yellow"], ["blue", "green"], ["red", "green"], ["yellow", "blue"], ["red", "yellow", "blue"]];
const SIZE_THEMES = ["animals", "fruits", "vehicles", "nature", "vegetables", "home"];
const STORIES = [...SEQUENCES, ...LIFE_SKILLS].filter((s) => s.steps.length <= 5);

const THEME_NAMES: Record<string, string> = { animals: "Animals", fruits: "Fruit", vegetables: "Vegetables", vehicles: "Things that go", nature: "Nature", home: "At home" };

/** Bottom panel: pieces in dashed squares to cut out. Returns the panel top. */
function piecesPanel(doc: SheetDoc, pieces: Piece[], share: number, pageTop: number) {
  const x0 = CUT_SAFE + 4;
  const x1 = doc.width - CUT_SAFE - 4;
  const bottom = FOOT(doc) - 12;
  const height = (bottom - pageTop) * share;
  const top = bottom - height;
  text(doc, "Cut out:", x0 + 26, top - 8, 12, { bold: true });
  doc.items.push({ type: "line", x1: x0 - 20, y1: top - 26, x2: x1 + 20, y2: top - 26, stroke: INK.ruling, width: 1 });
  const cols = Math.min(pieces.length, pieces.length > 4 ? Math.ceil(pieces.length / 2) : pieces.length);
  const rows = Math.ceil(pieces.length / cols);
  const cell = Math.min((x1 - x0) / cols, height / rows);
  const startX = x0 + ((x1 - x0) - cell * cols) / 2;
  pieces.forEach((p, i) => {
    const x = startX + (i % cols) * cell;
    const y = top + Math.floor(i / cols) * cell;
    const d = roundRectPath(x + 4, y + 4, cell - 8, cell - 8, 6);
    cutPath(doc, d);
    if (i === 0) scissorsAtStart(doc, d, 18);
    p.draw(doc, x + cell * 0.16, y + cell * 0.16, cell * 0.68);
  });
  lastCell = cell;
  return top - 40;
}
let lastCell = 80;

/** Target boxes with labels across the top area. */
function targetBoxes(doc: SheetDoc, top: number, bottom: number, labels: { label: string; draw?: (x: number, y: number, s: number) => void }[], slots: number) {
  const x0 = CUT_SAFE;
  const x1 = doc.width - CUT_SAFE;
  const w = (x1 - x0 - (labels.length - 1) * 12) / labels.length;
  labels.forEach((l, i) => {
    const x = x0 + i * (w + 12);
    doc.items.push({ type: "rect", x, y: top, w, h: bottom - top, radius: 12, stroke: INK.outline, width: 2 });
    text(doc, l.label, x + w / 2, top + 24, 16, { bold: true, align: "center" });
    l.draw?.(x + w / 2 - 14, top + 32, 28);
    // Glue spots
    const per = Math.ceil(slots / labels.length);
    const sz = Math.min(lastCell, w * 0.46, (bottom - top - 62) / Math.ceil(per / 2) - 8);
    for (let k = 0; k < per; k++) {
      const cx = x + w / 2 + ((k % 2) - 0.5) * (sz + 8);
      const cy = top + 50 + Math.floor(k / 2) * (sz + 8);
      doc.items.push({ type: "rect", x: cx - sz / 2, y: cy, w: sz, h: sz, radius: 8, stroke: INK.ruling, width: 1, dash: [4, 4] });
    }
  });
}

const artPiece = (a: Art, scale = 1): Piece => ({ draw: (doc, x, y, s) => drawArt(doc, a, x + (s * (1 - scale)) / 2, y + (s * (1 - scale)) / 2, s * scale, { width: Math.max(1.6, s * 0.035) }) });

export function drawCutPaste(doc: SheetDoc, top: number, variant: string, theme: string, seed: string) {
  const rand = rng(seed);
  const all = loadArt().filter((a) => a.vector);
  if (variant === "sort-category") {
    const [a, b] = theme.split("+") as [string, string];
    const pa = shuffle(themeArt(a), rand).slice(0, 3);
    const pb = shuffle(themeArt(b), rand).slice(0, 3);
    const panelTop = piecesPanel(doc, shuffle([...pa, ...pb], rand).map((x) => artPiece(x)), 0.46, top);
    targetBoxes(doc, top, panelTop, [{ label: THEME_NAMES[a] ?? capitalize(a) }, { label: THEME_NAMES[b] ?? capitalize(b) }], 6);
  } else if (variant === "sort-size") {
    const pics = shuffle(themeArt(theme), rand).slice(0, 3);
    const pieces = shuffle([...pics.map((p) => artPiece(p, 1)), ...pics.map((p) => artPiece(p, 0.45))], rand);
    const panelTop = piecesPanel(doc, pieces, 0.46, top);
    targetBoxes(doc, top, panelTop, [{ label: "Big" }, { label: "Small" }], 6);
  } else if (variant === "sort-colour") {
    const colours = theme.split("+");
    const pics = colours.flatMap((c) => shuffle(all.filter((a) => mainColour(a) === c), rand).slice(0, colours.length === 3 ? 2 : 3));
    const pieces = shuffle(pics, rand).map<Piece>((p) => ({ draw: (doc, x, y, s) => drawArtColoured(doc, p, x, y, s) }));
    const panelTop = piecesPanel(doc, pieces, 0.46, top);
    targetBoxes(
      doc,
      top,
      panelTop,
      colours.map((c) => ({ label: capitalize(c), draw: (x, y, s) => doc.items.push({ type: "circle", cx: x + s / 2, cy: y + s / 2, r: s / 2, fill: COLOUR_HEX[c], stroke: INK.outline, width: 1.2 }) })),
      pics.length,
    );
  } else if (variant === "shadows") {
    const pics = shuffle(themeArt(theme), rand).slice(0, 4);
    const panelTop = piecesPanel(doc, shuffle(pics, rand).map((p) => artPiece(p)), 0.36, top);
    const x0 = CUT_SAFE,
      x1 = doc.width - CUT_SAFE;
    const cell = Math.min((x1 - x0) / 2, (panelTop - top) / 2);
    pics.forEach((p, i) => {
      const x = x0 + (i % 2) * ((x1 - x0) / 2) + ((x1 - x0) / 2 - cell) / 2;
      const y = top + Math.floor(i / 2) * cell;
      doc.items.push({ type: "rect", x: x + 6, y: y + 6, w: cell - 12, h: cell - 12, radius: 10, stroke: INK.ruling, width: 1 });
      drawShadow(doc, p, x + cell * 0.18, y + cell * 0.18, cell * 0.64);
    });
  } else {
    // story: paste the pictures in order 1, 2, 3…
    const story = STORIES.find((s) => s.key === theme)!;
    const steps: { pic: Pic }[] = story.steps;
    const panelTop = piecesPanel(doc, shuffle(steps, rand).map<Piece>((s) => ({ draw: (doc, x, y, sz) => drawPic(doc, s.pic, x, y, sz) })), 0.36, top);
    const x0 = CUT_SAFE,
      x1 = doc.width - CUT_SAFE;
    const n = steps.length;
    const cols = n <= 4 ? 2 : 3;
    const w = (x1 - x0) / cols;
    const h = Math.min(w, (panelTop - top) / Math.ceil(n / cols));
    for (let i = 0; i < n; i++) {
      const x = x0 + (i % cols) * w;
      const y = top + Math.floor(i / cols) * h;
      doc.items.push({ type: "rect", x: x + 6, y: y + 6, w: w - 12, h: h - 12, radius: 10, stroke: INK.outline, width: 1.6 });
      doc.items.push({ type: "circle", cx: x + 24, cy: y + 24, r: 13, fill: INK.text });
      text(doc, String(i + 1), x + 24, y + 29.5, 15, { bold: true, align: "center", color: "#FFFFFF" });
    }
  }
}

type Variant = { variant: string; theme: string; ages: AgeGroup[]; title: string; how: string };
const VARIANTS: Variant[] = [
  ...PAIRS.map(([a, b]) => ({ variant: "sort-category", theme: `${a}+${b}`, ages: ["4-5", "5-6"] as AgeGroup[], title: `Cut and sort: ${THEME_NAMES[a]?.toLowerCase()} or ${THEME_NAMES[b]?.toLowerCase()}?`, how: "Cut out the pictures and glue each one in the right box." })),
  ...SIZE_THEMES.map((t) => ({ variant: "sort-size", theme: t, ages: ["4-5"] as AgeGroup[], title: `Cut and sort: big and small ${THEME_NAMES[t]?.toLowerCase()}`, how: "Cut out the pictures. Glue the big ones in Big and the small ones in Small." })),
  ...COLOUR_SETS.map((c) => ({ variant: "sort-colour", theme: c.join("+"), ages: ["4-5", "5-6"] as AgeGroup[], title: `Cut and sort by colour: ${c.join(", ")}`, how: "Print in colour. Cut out the pictures and glue each one in its colour box." })),
  ...SIZE_THEMES.map((t) => ({ variant: "shadows", theme: t, ages: ["4-5", "5-6"] as AgeGroup[], title: `Cut and paste: match the shadows (${THEME_NAMES[t]?.toLowerCase()})`, how: "Cut out each picture and glue it on top of its shadow." })),
  ...STORIES.map((s) => ({ variant: "story", theme: s.key, ages: ["5-6"] as AgeGroup[], title: `Cut and paste in order: ${s.title.toLowerCase()}`, how: "Cut out the pictures. Glue them in the boxes in the right order: 1, 2, 3…" })),
];

export const cutPasteGenerator: Generator = {
  section: "cut-and-paste",
  name: "Cut and paste",
  description: "Cut out pictures and glue them in the right place: sort by group, size and colour, match shadows, put stories in order.",
  category: "skills",
  subject: "art-motor",
  target: 50,
  combos: () => VARIANTS.flatMap((v) => v.ages.map((ageGroup) => ({ ageGroup, theme: v.theme, difficulty: ageGroup === "5-6" ? ("HARD" as const) : ("MEDIUM" as const), variant: v.variant }))),
  spec: ({ ageGroup, theme, variant }) => {
    const v = VARIANTS.find((x) => x.variant === variant && x.theme === theme)!;
    return {
      title: v.title,
      slug: `cut-and-paste-${variant}-${theme.replace(/\+/g, "-")}-age-${ageGroup}`,
      description: `${v.how} Builds scissor skills, gluing and ${variant === "story" ? "sequencing" : "sorting"}. ${SAFETY_NOTE}`,
      tags: ["cut-and-paste", "cutting", "fine-motor", variant, ...theme.split("+")],
      skills: ["scissor-skills", "fine-motor", variant === "story" ? "sequencing" : "problem-solving"],
      grades: [ageGroup],
      build: (paper) =>
        page(paper, v.title, v.how, (doc, top) => {
          drawCutPaste(doc, top, variant, theme, `${variant}${theme}${ageGroup}`);
          safetyFooter(doc);
        }),
    };
  },
  check: checkCuttingSheet,
};
