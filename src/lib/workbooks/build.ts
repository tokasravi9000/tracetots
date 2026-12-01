import "server-only";
import { createDoc, INK, type PaperSize, type SheetDoc } from "@/lib/sheets/doc";
import { GLYPHS } from "@/lib/sheets/glyphs";
import { generatorFor, prepareGenerators } from "@/lib/generators";
import { americanize } from "@/lib/generators/common";
import { text } from "@/lib/generators/layout";
import { SAFE, place, SHAPE_PATHS } from "@/lib/generators/skills/kit";
import { drawArt } from "@/lib/art/draw";
import { loadArt } from "@/lib/art/library";
import { spell } from "@/lib/region";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { drawingBySlug } from "@/lib/drawings/data";
import { drawSteps } from "@/lib/drawings/render";
import { activityCount, type WorkbookDef } from "./definitions";

/**
 * Builds every page of a workbook for one paper size. Front: cover (space for the
 * child's name, never stored), parent guide, contents. Then the activities (each with
 * a page number). Back: "I did it!" tracker and certificate.
 */

const CRAYON = "#1F4FD1";

/** Small TraceTots wordmark: the "t" logo mark + name (covers only). */
function wordmark(doc: SheetDoc, x: number, y: number, size: number) {
  doc.items.push({ type: "rect", x, y, w: size, h: size, radius: size * 0.2, stroke: "#DCE3EC", width: 1, fill: "#FFFFFF" });
  doc.items.push({ type: "line", x1: x + size * 0.22, y1: y + 2, x2: x + size * 0.22, y2: y + size - 2, stroke: "#D93B30", width: 1 });
  doc.items.push({ type: "path", d: GLYPHS.t!.d, x: x + size * 0.38, y: y + size * 0.14, scale: size * 0.0064, stroke: CRAYON, width: size * 0.07 });
  text(doc, "TraceTots", x + size + 8, y + size * 0.72, size * 0.62, { bold: true });
}

/** Wraps text to a width (approximate glyph width), returns the y after the last line. */
function para(doc: SheetDoc, value: string, x: number, y: number, size: number, maxW: number, opts: { color?: string } = {}) {
  const per = Math.floor(maxW / (size * 0.5));
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(" ")) {
    if ((line + " " + word).trim().length > per) {
      lines.push(line.trim());
      line = word;
    } else line += " " + word;
  }
  if (line.trim()) lines.push(line.trim());
  lines.forEach((l, i) => text(doc, l, x, y + i * size * 1.4, size, opts));
  return y + lines.length * size * 1.4;
}

function star(doc: SheetDoc, x: number, y: number, size: number, fill?: string) {
  doc.items.push({ type: "path", d: place(SHAPE_PATHS.star, x, y, size), x: 0, y: 0, scale: 1, stroke: INK.outline, width: 2, fill });
}

function frame(doc: SheetDoc) {
  doc.items.push({ type: "rect", x: SAFE, y: SAFE, w: doc.width - 2 * SAFE, h: doc.height - 2 * SAFE, radius: 18, stroke: INK.ruling, width: 2 });
}

function cover(w: WorkbookDef, paper: PaperSize, sp: (s: string) => string, drawingSlugs: string[] = []) {
  const doc = createDoc(paper, w.title);
  frame(doc);
  const cx = doc.width / 2;
  wordmark(doc, SAFE + 18, SAFE + 18, 26);
  text(doc, sp(w.title), cx, 190, 38, { bold: true, align: "center" });
  text(doc, sp(w.subtitle), cx, 222, 16, { align: "center", color: INK.muted });
  text(doc, "Workbook", cx, 150, 14, { bold: true, align: "center", color: CRAYON });
  const own = drawingSlugs.map((s) => drawingBySlug(s)).filter((d): d is NonNullable<typeof d> => Boolean(d)).slice(0, 5);
  if (own.length) {
    // Drawing books show their own drawings on the cover.
    const gap = Math.min(96, 480 / own.length);
    own.forEach((d, i) => drawSteps(doc, d, cx - (own.length * gap) / 2 + i * gap + (gap - 80) / 2, 258, 80, { kind: "finished" }));
  } else {
    const art = loadArt().filter((a) => a.vector && ["animals", "nature", "fruits"].includes(a.theme));
    const pics = [0, 7, 13, 21, 30].map((i) => art[i % art.length]!).filter(Boolean);
    pics.forEach((a, i) => drawArt(doc, a, cx - 230 + i * 96, 262, 76, { width: 2 }));
  }
  // Child's name: a blank line to write on (never stored).
  text(doc, "This book belongs to:", cx, 420, 16, { align: "center" });
  doc.items.push({ type: "line", x1: cx - 170, y1: 470, x2: cx + 170, y2: 470, stroke: INK.text, width: 1.5 });
  text(doc, `Ages ${w.ages}`, cx, 530, 20, { bold: true, align: "center" });
  text(doc, `Levels: ${w.levels.join(" · ")}`, cx, 560, 13, { align: "center", color: INK.muted });
  if (w.slug.includes("scissor") || w.slug.includes("cut") || w.slug.includes("motor") || w.slug.includes("cutting"))
    text(doc, "Use child-safe scissors with an adult watching.", cx, doc.height - SAFE - 40, 13, { bold: true, align: "center" });
  text(doc, `${w.pages} pages · tracetots.com`, cx, doc.height - SAFE - 20, 11, { align: "center", color: INK.muted });
  return doc;
}

function parentGuide(w: WorkbookDef, paper: PaperSize, sp: (s: string) => string) {
  const doc = createDoc(paper, "Parent guide");
  frame(doc);
  const x = SAFE + 28;
  text(doc, "For grown-ups: how to use this book", x, SAFE + 50, 22, { bold: true });
  const maxW = doc.width - 2 * SAFE - 56;
  para(doc, sp(w.description), x, SAFE + 80, 12.5, maxW, { color: INK.muted });
  const sections: [string, string[]][] = [
    ["How to help", ["Sit next to your child and say each step out loud.", "Let them try first. Help only when they ask or get stuck.", "Praise the effort: “You kept going!” matters more than neat lines."]],
    ["Safety", w.tips.some((t) => /scissor|Scissor/.test(t)) ? w.tips.filter((t) => /scissor|Scissor/.test(t)).concat(["Keep glue, small pieces and scissors away from younger brothers and sisters."]) : ["Sit at a table with good light. Chunky crayons and pencils are easiest for small hands.", "Keep pen and marker lids away from little ones."]],
    ["How long each day", ["5 to 10 minutes is plenty: one or two pages a day.", "Stop while it is still fun. Tired hands make wobbly lines."]],
    ["Tips for this book", w.tips.filter((t) => !/scissor|Scissor|5 to 10/.test(t))],
    ["The “I did it!” page", ["After each page, your child colours a star on the tracker at the back.", "Finished the book? Fill in the certificate together and celebrate!"]],
  ];
  let y = SAFE + 130;
  for (const [h, lines] of sections) {
    if (!lines.length) continue;
    text(doc, h, x, y, 15, { bold: true, color: CRAYON });
    y += 22;
    for (const l of lines) {
      doc.items.push({ type: "circle", cx: x + 4, cy: y - 4, r: 2.4, fill: INK.text });
      y = para(doc, sp(l), x + 14, y, 12.5, maxW - 14) + 4;
    }
    y += 12;
  }
  return doc;
}

function contents(w: WorkbookDef, paper: PaperSize, titles: string[]) {
  const doc = createDoc(paper, "Contents");
  frame(doc);
  const x = SAFE + 28;
  text(doc, "What’s inside", x, SAFE + 50, 22, { bold: true });
  const lineH = Math.min(22, (doc.height - SAFE * 2 - 110) / titles.length);
  titles.forEach((t, i) => {
    const y = SAFE + 90 + i * lineH;
    text(doc, t.length > 70 ? `${t.slice(0, 68)}…` : t, x, y, Math.min(12, lineH * 0.6));
    text(doc, String(i + 4), doc.width - SAFE - 28, y, Math.min(12, lineH * 0.6), { align: "right", color: INK.muted });
  });
  return doc;
}

function tracker(w: WorkbookDef, paper: PaperSize, n: number) {
  const doc = createDoc(paper, "I did it!");
  frame(doc);
  const cx = doc.width / 2;
  text(doc, "I did it!", cx, SAFE + 60, 34, { bold: true, align: "center" });
  text(doc, "Colour a star for every page you finish.", cx, SAFE + 86, 13, { align: "center", color: INK.muted });
  const cols = 5;
  const rows = Math.ceil(n / cols);
  const cell = Math.min((doc.width - 2 * SAFE - 60) / cols, (doc.height - 2 * SAFE - 150) / rows);
  const x0 = cx - (cols * cell) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i % cols) * cell,
      y = SAFE + 110 + Math.floor(i / cols) * cell;
    star(doc, x + cell * 0.12, y + cell * 0.05, cell * 0.76);
    text(doc, String(i + 4), x + cell / 2, y + cell * 0.62, Math.min(14, cell * 0.2), { align: "center", bold: true });
  }
  return doc;
}

function certificate(w: WorkbookDef, paper: PaperSize, sp: (s: string) => string) {
  const doc = createDoc(paper, "Certificate");
  doc.items.push({ type: "rect", x: SAFE, y: SAFE, w: doc.width - 2 * SAFE, h: doc.height - 2 * SAFE, radius: 10, stroke: CRAYON, width: 6 });
  doc.items.push({ type: "rect", x: SAFE + 12, y: SAFE + 12, w: doc.width - 2 * SAFE - 24, h: doc.height - 2 * SAFE - 24, radius: 6, stroke: "#FDD835", width: 3 });
  const cx = doc.width / 2;
  for (let i = 0; i < 5; i++) star(doc, cx - 150 + i * 64, 120, 44, "#FDD835");
  text(doc, "Certificate", cx, 230, 40, { bold: true, align: "center" });
  text(doc, "Well done!", cx, 270, 22, { align: "center", color: CRAYON });
  text(doc, "This certificate is for", cx, 340, 15, { align: "center" });
  doc.items.push({ type: "line", x1: cx - 170, y1: 395, x2: cx + 170, y2: 395, stroke: INK.text, width: 1.5 });
  text(doc, "for finishing the", cx, 440, 15, { align: "center" });
  text(doc, `${sp(w.title)} workbook`, cx, 474, 24, { bold: true, align: "center" });
  text(doc, "Date:", cx - 170, 560, 13);
  doc.items.push({ type: "line", x1: cx - 130, y1: 562, x2: cx - 10, y2: 562, stroke: INK.muted, width: 1 });
  text(doc, "Signed:", cx + 10, 560, 13);
  doc.items.push({ type: "line", x1: cx + 62, y1: 562, x2: cx + 170, y2: 562, stroke: INK.muted, width: 1 });
  wordmark(doc, cx - 60, doc.height - SAFE - 64, 24);
  return doc;
}

/** All pages of a workbook. US Letter uses American spelling for English text. */
export async function buildWorkbook(w: WorkbookDef, paper: PaperSize, opts: { allowUnreviewed?: boolean } = {}) {
  await ensureShaper();
  await prepareGenerators();
  const us = paper === "LETTER";
  const sp = (s: string) => (us ? spell(s, "en-US") : s);
  const refs = w.activities();
  if (refs.length !== activityCount(w)) throw new Error(`${w.slug}: ${refs.length} activities, expected ${activityCount(w)}`);
  const pages: SheetDoc[] = [];
  const titles: string[] = [];
  refs.forEach((r, i) => {
    const gen = generatorFor(r.section)!;
    const spec = gen.spec(r.input);
    // Never print unreviewed content (e.g. a step drawing nobody has checked yet).
    if (spec.reviewed === false && !opts.allowUnreviewed) throw new Error(`not reviewed yet: ${r.input.theme} (review it in the admin first)`);
    let doc = spec.build(paper);
    if (us && (gen.language ?? "en") === "en") doc = americanize(doc);
    const problems = gen.check?.(doc) ?? [];
    if (problems.length) throw new Error(`${w.slug} page ${i + 4}: ${problems.join("; ")}`);
    text(doc, String(i + 4), doc.width - SAFE, doc.height - SAFE, 10, { align: "right", color: INK.muted });
    pages.push(doc);
    titles.push(sp(spec.subtitle ? `${spec.title} – ${spec.subtitle}` : spec.title));
  });
  const drawn = [...new Set(refs.filter((r) => r.section === "how-to-draw").map((r) => r.input.theme))];
  return [cover(w, paper, sp, drawn), parentGuide(w, paper, sp), contents(w, paper, titles), ...pages, tracker(w, paper, pages.length), certificate(w, paper, sp)];
}
