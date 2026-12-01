"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { createJobForInputs, processNextBatch } from "@/lib/generation/runner";
import { rebuildSelect, rebuildSheet } from "@/lib/generation/rebuild";
import { howToDrawGenerator } from "@/lib/generators/how-to-draw";
import { checkDrawing, svgStrokeWidth } from "./checks";
import { loadDrawings } from "./data";
import { parseStepSvg, reorderSteps } from "./parse";

type R = { ok: boolean; message: string; errors?: string[] };
const FORBIDDEN: R = { ok: false, message: "Admins only." };
const admin = async () => {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
};
const SECTION = "how-to-draw";
const sheetsOf = (slug: string) => ({ section: { slug: SECTION }, generationParams: { path: ["theme"], equals: slug } });

/**
 * Brings a drawing's sheets in line with it: rebuilds existing ones in place, generates
 * missing formats, and removes sheets whose inputs no longer exist (e.g. difficulty changed).
 * Sheets of unreviewed drawings stay unpublished.
 */
async function syncSheets(slug: string, userId: string) {
  await loadDrawings(true);
  const d = (await loadDrawings()).find((x) => x.slug === slug);
  const existing = await db.worksheet.findMany({ where: sheetsOf(slug), select: { ...rebuildSelect, status: true } });
  let rebuilt = 0,
    removed = 0;
  for (const w of existing) {
    try {
      await rebuildSheet(w);
      rebuilt++;
    } catch {
      // Inputs changed (difficulty, format no longer made): take the old sheet off the site.
      await db.worksheet.update({ where: { id: w.id }, data: { status: "REJECTED", publishedAt: null } });
      removed++;
    }
  }
  let created = 0;
  if (d) {
    const inputs = howToDrawGenerator.combos().filter((c) => c.theme === slug);
    const job = await createJobForInputs(SECTION, inputs, d.reviewed, userId);
    if (job) {
      for (let i = 0; i < 20; i++) {
        const { job: j } = await processNextBatch(job.id);
        if (!j || j.status === "DONE" || j.status === "FAILED") {
          created = j?.created ?? 0;
          break;
        }
      }
    }
  }
  revalidateTag("worksheets", "max");
  return { rebuilt, created, removed };
}

/** Takes a drawing's sheets off the site (after an edit or un-reviewing). */
async function unpublish(slug: string) {
  const r = await db.worksheet.updateMany({ where: { ...sheetsOf(slug), status: "PUBLISHED" }, data: { status: "PENDING_REVIEW", publishedAt: null } });
  return r.count;
}

const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes.").max(40);

/** Upload a new SVG (or replace one). Rejects files without step layers, with clear reasons. */
export async function uploadDrawingAction(form: FormData): Promise<R & { slug?: string }> {
  const u = await admin();
  if (!u) return FORBIDDEN;
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose an SVG file." };
  if (file.size > 300_000) return { ok: false, message: "That file is too big (300 KB max). Simplify the drawing." };
  const svg = await file.text();
  const parsed = parseStepSvg(svg);
  if (!parsed.ok) return { ok: false, message: "This SVG can't be used yet:", errors: parsed.errors };
  const slug = slugSchema.safeParse(String(form.get("slug") || file.name.replace(/\.svg$/i, "")));
  if (!slug.success) return { ok: false, message: slug.error.issues[0]!.message };
  const theme = z.enum(["animals", "nature", "things", "seasonal"]).catch("animals").parse(form.get("theme"));
  const n = parsed.drawing.steps.length;
  const existing = await db.drawing.findUnique({ where: { slug: slug.data } });
  const instructions = existing && existing.instructions.length === n ? existing.instructions : Array.from({ length: n }, (_, i) => (i === 0 ? "Draw a big shape to start." : `Add step ${i + 1}.`));
  const difficulty = n <= 4 ? "EASY" : n <= 6 ? "MEDIUM" : "HARD";
  const title = slug.data.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  await db.drawing.upsert({
    where: { slug: slug.data },
    update: { svg, reviewed: false, reviewedBy: null, reviewedAt: null, instructions, difficulty, ageGroups: difficulty === "EASY" ? ["3-4", "4-5"] : difficulty === "MEDIUM" ? ["4-5", "5-6"] : ["5-6"] },
    create: { slug: slug.data, theme, svg, titleEnGB: title, titleEnUS: title, titleHi: title, difficulty, ageGroups: difficulty === "EASY" ? ["3-4", "4-5"] : difficulty === "MEDIUM" ? ["4-5", "5-6"] : ["5-6"], shapes: [], instructions, license: "", source: "" },
  });
  if (existing) await unpublish(slug.data);
  await loadDrawings(true);
  const issues = checkDrawing(parsed.drawing, instructions, { strokeWidth: svgStrokeWidth(svg) });
  return { ok: true, slug: slug.data, message: `Saved ${n} steps. Add titles, instructions, licence and source, then review it.${issues.length ? ` ${issues.length} thing(s) to check below.` : ""}` };
}

const metaSchema = z.object({
  slug: slugSchema,
  titleEnGB: z.string().trim().min(2).max(40),
  titleEnUS: z.string().trim().min(2).max(40),
  titleHi: z.string().trim().min(1).max(40),
  theme: z.enum(["animals", "nature", "things", "seasonal"]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  shapes: z.string().max(200),
  symmetric: z.boolean(),
  license: z.string().trim().min(2, "Add the licence (e.g. CC0-1.0 for your own drawing).").max(80),
  source: z.string().trim().min(2, "Add where the drawing comes from.").max(300),
  instructions: z.string().max(3000),
});

/** Saves titles, difficulty, instructions… Text is printed on the sheets, so they are rebuilt and need review again. */
export async function saveDrawingAction(input: unknown): Promise<R> {
  const u = await admin();
  if (!u) return FORBIDDEN;
  const p = metaSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]!.message };
  const d = p.data;
  const row = await db.drawing.findUnique({ where: { slug: d.slug } });
  if (!row) return { ok: false, message: "Unknown drawing." };
  const instructions = d.instructions.split("\n").map((s) => s.trim()).filter(Boolean);
  const parsed = parseStepSvg(row.svg);
  if (parsed.ok && instructions.length !== parsed.drawing.steps.length) return { ok: false, message: `Write one instruction per step (${parsed.drawing.steps.length} lines).` };
  const ageGroups = d.difficulty === "EASY" ? ["3-4", "4-5"] : d.difficulty === "MEDIUM" ? ["4-5", "5-6"] : ["5-6"];
  await db.drawing.update({
    where: { slug: d.slug },
    data: { titleEnGB: d.titleEnGB, titleEnUS: d.titleEnUS, titleHi: d.titleHi, theme: d.theme, difficulty: d.difficulty, ageGroups, shapes: d.shapes.split(",").map((s) => s.trim()).filter(Boolean), symmetric: d.symmetric, license: d.license, source: d.source, instructions, reviewed: false, reviewedBy: null, reviewedAt: null },
  });
  const off = await unpublish(d.slug);
  const r = await syncSheets(d.slug, u.id);
  return { ok: true, message: `Saved. ${r.rebuilt} sheets rebuilt, ${r.created} new${r.removed ? `, ${r.removed} removed` : ""}.${off ? ` ${off} taken off the site until you review it again.` : " Review it to publish."}` };
}

/** Moves step `from` (1-based) up or down. Instructions move with it. */
export async function moveStepAction(input: unknown): Promise<R> {
  const u = await admin();
  if (!u) return FORBIDDEN;
  const p = z.object({ slug: slugSchema, step: z.coerce.number().int().min(1), dir: z.enum(["up", "down"]) }).safeParse(input);
  if (!p.success) return { ok: false, message: "Bad request." };
  const row = await db.drawing.findUnique({ where: { slug: p.data.slug } });
  const parsed = row ? parseStepSvg(row.svg) : null;
  if (!row || !parsed?.ok) return { ok: false, message: "Unknown drawing." };
  const ids = [...parsed.stepIds];
  const i = p.data.step - 1,
    j = p.data.dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return { ok: false, message: "Can't move that way." };
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  const ins = [...row.instructions];
  if (ins.length === ids.length) [ins[i], ins[j]] = [ins[j]!, ins[i]!];
  await db.drawing.update({ where: { slug: row.slug }, data: { svg: reorderSteps(row.svg, ids), instructions: ins, reviewed: false, reviewedBy: null, reviewedAt: null } });
  await unpublish(row.slug);
  const r = await syncSheets(row.slug, u.id);
  return { ok: true, message: `Step ${p.data.step} moved ${p.data.dir}. ${r.rebuilt + r.created} sheets updated; review it again to publish.` };
}

/** Marks a drawing reviewed (publishes its sheets) or not reviewed (takes them off the site). */
export async function setDrawingReviewedAction(input: unknown): Promise<R> {
  const u = await admin();
  if (!u) return FORBIDDEN;
  const p = z.object({ slug: slugSchema, reviewed: z.boolean() }).safeParse(input);
  if (!p.success) return { ok: false, message: "Bad request." };
  const row = await db.drawing.findUnique({ where: { slug: p.data.slug } });
  if (!row) return { ok: false, message: "Unknown drawing." };
  if (p.data.reviewed) {
    const parsed = parseStepSvg(row.svg);
    if (!parsed.ok) return { ok: false, message: `The SVG has problems: ${parsed.errors.join(" ")}` };
    const issues = checkDrawing(parsed.drawing, row.instructions, { strokeWidth: svgStrokeWidth(row.svg) });
    if (issues.length) return { ok: false, message: `Fix these first: ${issues.map((x) => (x.step ? `step ${x.step} ${x.problem}` : x.problem)).join("; ")}.` };
    if (!row.license || !row.source) return { ok: false, message: "Add the licence and source before reviewing." };
    await db.drawing.update({ where: { slug: row.slug }, data: { reviewed: true, reviewedBy: u.name ?? u.email, reviewedAt: new Date() } });
    const r = await syncSheets(row.slug, u.id);
    const pub = await db.worksheet.updateMany({ where: { ...sheetsOf(row.slug), status: "PENDING_REVIEW" }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    revalidateTag("worksheets", "max");
    return { ok: true, message: `Reviewed. ${pub.count} sheets published (${r.created} new).` };
  }
  await db.drawing.update({ where: { slug: row.slug }, data: { reviewed: false, reviewedBy: null, reviewedAt: null } });
  const off = await unpublish(row.slug);
  revalidateTag("worksheets", "max");
  return { ok: true, message: `Marked not reviewed. ${off} sheets taken off the site.` };
}

/** Creates any missing sheets for a drawing (e.g. right after uploading it). */
export async function generateDrawingSheetsAction(input: unknown): Promise<R> {
  const u = await admin();
  if (!u) return FORBIDDEN;
  const p = z.object({ slug: slugSchema }).safeParse(input);
  if (!p.success) return { ok: false, message: "Bad request." };
  const r = await syncSheets(p.data.slug, u.id);
  return { ok: true, message: `${r.created} new sheets, ${r.rebuilt} rebuilt.` };
}
