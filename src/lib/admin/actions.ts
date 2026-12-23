"use server";

import { updateTag } from "next/cache";
import { blockText, publishGuard, summariseBlocks, type Block } from "./publish-guard";
import { z } from "zod";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
import { adminWorksheetWhere, UNPUBLISHED } from "./queries";
import { getCurrentUser } from "@/lib/auth/dal";
import { storage, storageKeys } from "@/lib/storage";
import { clearWorksheetImages } from "@/lib/worksheets/image";
import { imageInfo, watermarkImage } from "@/lib/sheets/preview";
import { MAX_IMAGE_BYTES, MAX_PDF_BYTES, slugify, worksheetMetaSchema } from "@/lib/validation/admin";
import type { ActionResult } from "@/lib/validation/auth";
import type { WorksheetStatus } from "@/generated/prisma/enums";

/** Every admin action re-checks the role on the server. Never trust the UI. */
async function adminOrNull() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}
const FORBIDDEN: ActionResult = { ok: false, message: "Only admins can do that." };
const idSchema = z.string().min(1).max(40);

function refresh(slug?: string) {
  updateTag("worksheets");
  if (slug) updateTag(`worksheet:${slug}`);
}

// ───────── Status / delete ─────────

export async function setWorksheetStatusAction(id: unknown, status: unknown): Promise<ActionResult> {
  if (!(await adminOrNull())) return FORBIDDEN;
  const parsedId = idSchema.safeParse(id);
  const parsedStatus = z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED"]).safeParse(status);
  if (!parsedId.success || !parsedStatus.success) return { ok: false, message: "Something went wrong." };

  const sheet = await db.worksheet.findUnique({
    where: { id: parsedId.data },
    select: { slug: true, publishedAt: true, generationParams: true, section: { select: { slug: true } } },
  });
  if (!sheet) return { ok: false, message: "That sheet no longer exists." };
  if (parsedStatus.data === "PUBLISHED") {
    const blocked = (await publishGuard())(sheet);
    if (blocked) return { ok: false, message: `Not yet: ${blockText(blocked)}.` };
  }
  await db.worksheet.update({
    where: { id: parsedId.data },
    data: {
      status: parsedStatus.data,
      publishedAt: parsedStatus.data === "PUBLISHED" ? (sheet.publishedAt ?? new Date()) : sheet.publishedAt,
    },
  });
  refresh(sheet.slug);
  return { ok: true };
}

const bulkSchema = z.object({
  /** "PUBLISHED" = approve, "REJECTED" = reject */
  status: z.enum(["PUBLISHED", "REJECTED"]),
  /** Selected sheets… */
  ids: z.array(idSchema).max(5000).optional(),
  /** …or every sheet waiting for review (optionally in one section). */
  all: z.object({ section: z.string().max(80).optional() }).optional(),
});

export type BulkReviewResult = ActionResult & { done?: number; skipped?: { reason: string; count: number }[] };

/**
 * Approve or reject many sheets at once (Review queue). Only sheets still waiting for review
 * are touched. Approving runs the same checks as one-by-one approval; sheets that can't be
 * published yet are skipped and reported with the reason.
 */
export async function bulkReviewAction(input: unknown): Promise<BulkReviewResult> {
  if (!(await adminOrNull())) return FORBIDDEN;
  const p = bulkSchema.safeParse(input);
  if (!p.success || (!p.data.ids?.length && !p.data.all)) return { ok: false, message: "Choose at least one sheet." };
  const { status, ids, all } = p.data;
  const where = {
    status: "PENDING_REVIEW" as const,
    ...(ids?.length ? { id: { in: ids } } : {}),
    ...(all?.section ? { section: { slug: all.section } } : {}),
  };
  const sheets = await db.worksheet.findMany({
    where,
    select: { id: true, generationParams: true, section: { select: { slug: true } } },
  });
  if (!sheets.length)
    return { ok: true, done: 0, message: "Nothing to do: those sheets are no longer waiting for review." };

  let allowed = sheets.map((s) => s.id);
  const blocks: Block[] = [];
  if (status === "PUBLISHED") {
    const blockedBy = await publishGuard();
    allowed = [];
    for (const s of sheets) {
      const b = blockedBy(s);
      if (b) blocks.push(b);
      else allowed.push(s.id);
    }
  }
  const now = new Date();
  for (let i = 0; i < allowed.length; i += 1000) {
    const chunk = allowed.slice(i, i + 1000);
    await db.$transaction([
      // Keep an earlier publish date if a sheet had one; otherwise "now".
      db.worksheet.updateMany({
        where: { id: { in: chunk }, status: "PENDING_REVIEW", publishedAt: null },
        data: { status, ...(status === "PUBLISHED" ? { publishedAt: now } : {}) },
      }),
      db.worksheet.updateMany({ where: { id: { in: chunk }, status: "PENDING_REVIEW" }, data: { status } }),
    ]);
  }
  refresh();
  const verb = status === "PUBLISHED" ? "Approved and published" : "Rejected";
  const skippedList = summariseBlocks(blocks);
  const skippedTotal = blocks.length;
  return {
    ok: true,
    done: allowed.length,
    skipped: skippedList,
    message: allowed.length
      ? `${verb} ${allowed.length} sheet${allowed.length === 1 ? "" : "s"}.${skippedTotal ? ` ${skippedTotal} skipped (see below).` : ""}`
      : `Nothing approved: ${skippedTotal} sheet${skippedTotal === 1 ? "" : "s"} can't be published yet.`,
  };
}

const publishAllSchema = z.object({
  q: z.string().max(80).optional(),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED"]).optional(),
  job: z
    .string()
    .regex(/^[a-z0-9]{10,40}$/)
    .optional(),
});

/**
 * Admin → Worksheets "Publish all": publishes every draft and every sheet waiting for review that
 * matches the list's current filters (search, status, job), across all pages. Rejected sheets are
 * left alone. Runs the same checks as one-by-one publishing: sheets from unreviewed Hindi lists
 * or unreviewed drawings are skipped and reported.
 */
export async function publishAllAction(input: unknown): Promise<BulkReviewResult> {
  if (!(await adminOrNull())) return FORBIDDEN;
  const p = publishAllSchema.safeParse(input);
  if (!p.success) return { ok: false, message: "Something went wrong." };
  const where = { AND: [adminWorksheetWhere(p.data), { status: { in: UNPUBLISHED } }] };
  const sheets = await db.worksheet.findMany({
    where,
    select: { id: true, generationParams: true, section: { select: { slug: true } } },
  });
  if (!sheets.length)
    return { ok: true, done: 0, message: "Nothing to publish: every sheet here is already published." };

  const blockedBy = await publishGuard();
  const allowed: string[] = [];
  const blocks: Block[] = [];
  for (const s of sheets) {
    const b = blockedBy(s);
    if (b) blocks.push(b);
    else allowed.push(s.id);
  }
  const now = new Date();
  for (let i = 0; i < allowed.length; i += 1000) {
    const chunk = allowed.slice(i, i + 1000);
    const still = { id: { in: chunk }, status: { in: UNPUBLISHED } };
    await db.$transaction([
      // Keep an earlier publish date if a sheet had one (unpublished, then published again).
      db.worksheet.updateMany({
        where: { ...still, publishedAt: null },
        data: { status: "PUBLISHED", publishedAt: now },
      }),
      db.worksheet.updateMany({ where: still, data: { status: "PUBLISHED" } }),
    ]);
  }
  refresh();
  const skipped = blocks.length;
  return {
    ok: true,
    done: allowed.length,
    skipped: summariseBlocks(blocks),
    message: allowed.length
      ? `Published ${allowed.length.toLocaleString("en-GB")} sheet${allowed.length === 1 ? "" : "s"}.${skipped ? ` ${skipped} skipped (see below).` : ""}`
      : `Nothing published: ${skipped} sheet${skipped === 1 ? "" : "s"} can't be published yet.`,
  };
}

export async function deleteWorksheetAction(id: unknown): Promise<ActionResult> {
  if (!(await adminOrNull())) return FORBIDDEN;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Something went wrong." };
  const sheet = await db.worksheet.findUnique({
    where: { id: parsed.data },
    select: { slug: true, previewImageKey: true, files: { select: { fileKey: true } } },
  });
  if (!sheet) return { ok: true };
  await db.worksheet.delete({ where: { id: parsed.data } });
  for (const key of [sheet.previewImageKey, ...sheet.files.map((f) => f.fileKey)]) {
    await storage.delete(key).catch((e) => console.error("Could not delete file", key, e));
  }
  await clearWorksheetImages(parsed.data).catch((e) => console.error("Could not delete images", e));
  refresh(sheet.slug);
  return { ok: true };
}

// ───────── Create / edit ─────────

async function readFile(form: FormData, name: string) {
  const file = form.get(name);
  if (!(file instanceof File) || file.size === 0) return null;
  return { name: file.name, size: file.size, bytes: new Uint8Array(await file.arrayBuffer()) };
}

async function checkPdf(file: { size: number; bytes: Uint8Array }) {
  if (file.size > MAX_PDF_BYTES) return { error: "The PDF is too big (15 MB max)." };
  if (Buffer.from(file.bytes.subarray(0, 5)).toString("ascii") !== "%PDF-") return { error: "That file isn’t a PDF." };
  try {
    const pdf = await PDFDocument.load(file.bytes, { ignoreEncryption: true, updateMetadata: false });
    return { pages: pdf.getPageCount() };
  } catch {
    return { error: "We couldn’t open that PDF. Is it damaged?" };
  }
}

/**
 * Creates (no id) or updates a worksheet from the admin form.
 * FormData: meta (JSON), pdfA4, pdfLetter, preview (files).
 */
export async function saveWorksheetAction(form: FormData): Promise<ActionResult & { id?: string }> {
  const admin = await adminOrNull();
  if (!admin) return FORBIDDEN;

  const id = form.get("id");
  const existing =
    typeof id === "string" && id
      ? await db.worksheet.findUnique({
          where: { id },
          select: {
            id: true,
            slug: true,
            previewImageKey: true,
            publishedAt: true,
            generationParams: true,
            section: { select: { slug: true } },
          },
        })
      : null;
  if (id && !existing) return { ok: false, message: "That sheet no longer exists." };

  let metaJson: unknown;
  try {
    metaJson = JSON.parse(String(form.get("meta") ?? "{}"));
  } catch {
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  const parsed = worksheetMetaSchema.safeParse(metaJson);
  if (!parsed.success)
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  const meta = parsed.data;
  const slug = meta.slug || slugify(meta.title);
  if (!slug) return { ok: false, fieldErrors: { slug: ["Please add a web address (slug)."] } };

  const clash = await db.worksheet.findUnique({ where: { slug }, select: { id: true } });
  if (clash && clash.id !== existing?.id)
    return { ok: false, fieldErrors: { slug: ["Another sheet already uses this address."] } };

  const [category, subject] = await Promise.all([
    db.category.findUnique({ where: { slug: meta.category }, select: { id: true } }),
    db.subject.findUnique({ where: { slug: meta.subject }, select: { id: true } }),
  ]);
  if (!category) return { ok: false, fieldErrors: { category: ["Pick an activity."] } };
  if (!subject) return { ok: false, fieldErrors: { subject: ["Pick a subject."] } };

  // Files: required when creating, optional when editing.
  const [pdfA4, pdfLetter, preview] = await Promise.all([
    readFile(form, "pdfA4"),
    readFile(form, "pdfLetter"),
    readFile(form, "preview"),
  ]);
  if (!existing && !pdfA4) return { ok: false, fieldErrors: { pdfA4: ["Add the A4 PDF."] } };
  if (!existing && !preview) return { ok: false, fieldErrors: { preview: ["Add a preview image."] } };

  let pageCount: number | undefined;
  for (const [field, file] of [
    ["pdfA4", pdfA4],
    ["pdfLetter", pdfLetter],
  ] as const) {
    if (!file) continue;
    const check = await checkPdf(file);
    if ("error" in check) return { ok: false, fieldErrors: { [field]: [check.error!] } };
    pageCount ??= check.pages;
  }
  let previewPng: ReturnType<typeof watermarkImage> | undefined;
  if (preview) {
    if (preview.size > MAX_IMAGE_BYTES)
      return { ok: false, fieldErrors: { preview: ["The image is too big (8 MB max)."] } };
    const info = imageInfo(preview.bytes);
    if (!info) return { ok: false, fieldErrors: { preview: ["Use a PNG, JPG or WebP image."] } };
    if (info.width < 400)
      return { ok: false, fieldErrors: { preview: ["The image is too small. Use at least 800 pixels wide."] } };
    previewPng = watermarkImage(preview.bytes, info.mime, info.width, info.height);
  }

  const tags = meta.tags
    .split(",")
    .map((t) => slugify(t))
    .filter(Boolean)
    .slice(0, 12);
  const status = meta.status as WorksheetStatus;
  if (status === "PUBLISHED" && existing) {
    const blocked = (await publishGuard())(existing);
    if (blocked) return { ok: false, message: `Not yet: ${blockText(blocked)}.` };
  }
  const data = {
    title: meta.title,
    slug,
    description: meta.description,
    difficulty: meta.difficulty,
    status,
    categoryId: category.id,
    subjectId: subject.id,
    ...(pageCount ? { pageCount } : {}),
    publishedAt: status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : (existing?.publishedAt ?? null),
    grades: { set: [] as { slug: string }[], connect: meta.grades.map((s) => ({ slug: s })) },
    skills: { set: [] as { slug: string }[], connect: meta.skills.map((s) => ({ slug: s })) },
    tags: {
      set: [] as { slug: string }[],
      connectOrCreate: tags.map((t) => ({ where: { slug: t }, create: { slug: t, name: t.replace(/-/g, " ") } })),
    },
  };

  const sheet = existing
    ? await db.worksheet.update({ where: { id: existing.id }, data, select: { id: true } })
    : await db.worksheet.create({
        data: {
          ...data,
          grades: { connect: data.grades.connect },
          skills: { connect: data.skills.connect },
          tags: { connectOrCreate: data.tags.connectOrCreate },
          source: "MANUAL",
          createdById: admin.id,
          previewImageKey: "pending",
        },
        select: { id: true },
      });

  for (const [paper, file] of [
    ["A4", pdfA4],
    ["LETTER", pdfLetter],
  ] as const) {
    if (!file) continue;
    const key = storageKeys.worksheetPdf(sheet.id, paper);
    await storage.put(key, file.bytes, { contentType: "application/pdf" });
    await db.worksheetFile.upsert({
      where: { worksheetId_paperSize: { worksheetId: sheet.id, paperSize: paper } },
      update: { fileKey: key, sizeBytes: file.size },
      create: { worksheetId: sheet.id, paperSize: paper, fileKey: key, sizeBytes: file.size },
    });
  }
  // A new PDF makes any stored "Download as image" PNG out of date.
  if (existing && (pdfA4 || pdfLetter)) await clearWorksheetImages(sheet.id).catch(() => {});
  if (previewPng) {
    const key = storageKeys.worksheetPreview(sheet.id, "png");
    await storage.put(key, previewPng.png, { contentType: "image/png" });
    await db.worksheet.update({
      where: { id: sheet.id },
      data: { previewImageKey: key, previewWidth: previewPng.width, previewHeight: previewPng.height },
    });
    if (existing && existing.previewImageKey !== key) await storage.delete(existing.previewImageKey).catch(() => {});
  }

  refresh(slug);
  if (existing && existing.slug !== slug) refresh(existing.slug);
  return { ok: true, id: sheet.id, message: existing ? "Changes saved." : "Worksheet created." };
}
