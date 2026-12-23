import "server-only";
import { scriptFor } from "@/config/languages";
import { spell } from "@/lib/region";
import { createHash } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { createDoc, INK, PAGE, type PaperSize, type SheetDoc } from "@/lib/sheets/doc";
import { header } from "@/lib/sheets/blocks";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { listsReviewed, type HindiListKey } from "@/lib/hindi/data";
import { sheetPreviewPng } from "@/lib/sheets/preview";
import { SEASONAL_THEMES, loadArt, type Art } from "@/lib/art/library";
import type { AgeGroup, Difficulty, GeneratedSheet, GenerateInput, Generator, SheetSpec } from "./types";

// ───────── Determinism ─────────

export function hashString(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

/** Stable hash of a combination: the same inputs always give the same hash. */
export function comboHash(section: string, input: GenerateInput) {
  return hashString(["v1", section, input.ageGroup, input.theme, input.difficulty, input.variant].join("|"));
}

/** Seeded random numbers, so a combination always draws the same sheet. */
export function rng(seedText: string) {
  let t = parseInt(hashString(seedText).slice(0, 8), 16) >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const shuffle = <T>(items: T[], rand: () => number) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};
export const pick = <T>(items: T[], rand: () => number) => items[Math.floor(rand() * items.length)]!;
export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { EASY: "easy", MEDIUM: "medium", HARD: "challenge" };
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ───────── Art helpers ─────────

export const COUNTING_THEMES = ["animals", "fruits", "vegetables", "vehicles", "nature", "home", "school", "festivals"];
/** Everyday themes plus seasonal ones (counting, picture sums and number matching have festival sets too). */
export const COUNTING_THEMES_WITH_SEASONAL = [...COUNTING_THEMES, ...SEASONAL_THEMES];

/** Vector art for a theme (usable everywhere). Falls back to all everyday vector art for empty themes. */
export function themeArt(theme: string): Art[] {
  const own = loadArt({ seasonal: true }).filter((a) => a.vector && a.theme === theme);
  return own.length ? own : loadArt().filter((a) => a.vector);
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ───────── Page ─────────

/** A standard sheet: title, one-line instruction, Name/Date line. No logo or footer. */
export function page(paper: PaperSize, title: string, instruction: string, draw: (doc: SheetDoc, top: number) => void) {
  const doc = createDoc(paper, title);
  const top = header(doc, title, instruction);
  draw(doc, top);
  return doc;
}

/** Bottom of the usable area (keeps a clear bottom margin). */
export const bottom = (doc: SheetDoc) => doc.height - 48;
export { INK };

// ───────── Generate + validate ─────────

async function validatePdf(bytes: Uint8Array, paper: PaperSize) {
  const pdf = await PDFDocument.load(bytes);
  const pages = pdf.getPages();
  if (pages.length !== 1) throw new Error(`Expected 1 page, got ${pages.length}`);
  const { width, height } = pages[0]!.getSize();
  const want = PAGE[paper];
  if (Math.abs(width - want.width) > 0.5 || Math.abs(height - want.height) > 0.5) {
    throw new Error(`Wrong page size ${width.toFixed(1)}×${height.toFixed(1)} for ${paper}`);
  }
  return pages.length;
}

/** American spelling for every text item of a sheet (text only; drawings are unchanged). */
export function americanize(doc: SheetDoc): SheetDoc {
  return { ...doc, items: doc.items.map((it) => (it.type === "text" ? { ...it, text: spell(it.text, "en-US") } : it)) };
}

/** The page for one paper size, exactly as the PDF draws it. */
export function paperDoc(gen: Generator, spec: SheetSpec, paper: PaperSize): SheetDoc {
  // US Letter files are for the USA region: American spelling on English sheets (colour → color).
  return paper === "LETTER" && (gen.language ?? "en") === "en" ? americanize(spec.build("LETTER")) : spec.build(paper);
}

/** False while the sheet uses content that is not reviewed yet (e.g. an unreviewed Hindi list). */
export const specReviewed = (spec: SheetSpec) =>
  (spec.reviewed ?? true) && (spec.reviewLists ? listsReviewed(spec.reviewLists as HindiListKey[]) : true);

/** Runs a generator for one input: builds A4 + Letter PDFs and a watermarked preview, then validates them. */
export async function runGenerator(gen: Generator, input: GenerateInput): Promise<GeneratedSheet> {
  await ensureShaper(); // Hindi text and letters are shaped with HarfBuzz
  await gen.prepare?.();
  const spec = gen.spec(input);
  const a4 = paperDoc(gen, spec, "A4");
  const letter = paperDoc(gen, spec, "LETTER");
  const [pdf, pdfLetter] = await Promise.all([
    renderPdf([a4], { title: spec.title }),
    renderPdf([letter], { title: (gen.language ?? "en") === "en" ? spell(spec.title, "en-US") : spec.title }),
  ]);
  for (const doc of [a4, letter]) {
    const problems = gen.check?.(doc) ?? [];
    if (problems.length) throw new Error(`Quality check failed (${doc.paper}): ${problems.join("; ")}`);
  }
  const pageCount = await validatePdf(pdf, "A4");
  await validatePdf(pdfLetter, "LETTER");
  const preview = sheetPreviewPng(a4);
  const grades = [...new Set<AgeGroup>([input.ageGroup, ...spec.grades])];
  return {
    pdf,
    pdfLetter,
    previewPng: preview.png,
    previewWidth: preview.width,
    previewHeight: preview.height,
    pageCount,
    title: spec.title,
    subtitle: spec.subtitle ?? null,
    language: gen.language ?? "en",
    script: scriptFor(gen.language ?? "en"),
    slug: spec.slug,
    description: spec.description,
    tags: spec.tags,
    skill: spec.skills,
    ageGroup: grades,
    category: gen.category,
    subject: gen.subject,
    section: gen.section,
    difficulty: input.difficulty,
    reviewed: specReviewed(spec),
    comboHash: comboHash(gen.section, input),
    params: { section: gen.section, ...input, ...(spec.reviewLists ? { reviewLists: spec.reviewLists } : {}) },
  };
}

/** Helper so each section file can export `generate(input)` with the shared interface. */
export const makeGenerate = (gen: Generator) => (input: GenerateInput) => runGenerator(gen, input);
