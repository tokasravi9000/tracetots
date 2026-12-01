import "server-only";
import { db } from "@/lib/db";
import { storage, storageKeys } from "@/lib/storage";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { sheetPreviewPng } from "@/lib/sheets/preview";
import { scriptFor } from "@/config/languages";
import { buildWorkbook } from "./build";
import type { WorkbookDef } from "./definitions";

export const WORKBOOK_SECTION = "workbooks";
export const PREVIEW_PAGES = 3;
export const workbookPageKey = (worksheetId: string, n: number) => `worksheets/${worksheetId}/page-${n}.png`;

/** Grades the workbook suits, from its "3–6" style age range. */
function gradesFor(ages: string) {
  const [a, b] = ages.split(/[–-]/).map(Number) as [number, number];
  return ["3-4", "4-5", "5-6"].filter((g) => Number(g[0]) >= a && Number(g[2]) <= b);
}

/**
 * Builds a workbook and saves it as one premium Worksheet (multi-page PDF, A4 + Letter)
 * inside a Pack with the "workbook" price tier, so buying, Premium access and downloads
 * all work like packs. Re-running replaces the files in place.
 */
export async function saveWorkbook(w: WorkbookDef, adminId: string | null) {
  const [a4, letter] = await Promise.all([buildWorkbook(w, "A4"), buildWorkbook(w, "LETTER")]);
  const [pdfA4, pdfLetter] = await Promise.all([renderPdf(a4, { title: `TraceTots: ${w.title}` }), renderPdf(letter, { title: `TraceTots: ${w.title}` })]);
  const previews = a4.slice(0, PREVIEW_PAGES).map((d) => sheetPreviewPng(d));

  const [category, subject] = await Promise.all([
    db.category.findUniqueOrThrow({ where: { slug: "skills" }, select: { id: true } }),
    db.subject.findUniqueOrThrow({ where: { slug: "art-motor" }, select: { id: true } }),
  ]);
  const section = await db.section.upsert({
    where: { slug: WORKBOOK_SECTION },
    update: {},
    create: { slug: WORKBOOK_SECTION, name: "Workbooks", description: "Multi-page workbooks with a cover, parent guide, progress tracker and certificate.", categoryId: category.id, sortOrder: 99 },
  });
  const slug = `workbook-${w.slug}`;
  const data = {
    title: `${w.title} workbook`,
    subtitle: w.language === "hi" ? w.subtitle : null,
    language: w.language,
    script: scriptFor(w.language),
    description: w.description,
    difficulty: "MEDIUM" as const,
    pageCount: a4.length,
    status: "PUBLISHED" as const,
    isPremium: true,
    previewWidth: previews[0]!.width,
    previewHeight: previews[0]!.height,
    categoryId: category.id,
    subjectId: subject.id,
    sectionId: section.id,
  };
  const existing = await db.worksheet.findUnique({ where: { slug }, select: { id: true, publishedAt: true } });
  const ws = existing
    ? await db.worksheet.update({ where: { id: existing.id }, data: { ...data, grades: { set: gradesFor(w.ages).map((g) => ({ slug: g })) } } })
    : await db.worksheet.create({
        data: { ...data, slug, source: "TEMPLATE", publishedAt: new Date(), previewImageKey: "pending", createdById: adminId, grades: { connect: gradesFor(w.ages).map((g) => ({ slug: g })) } },
      });

  const previewKey = storageKeys.worksheetPreview(ws.id, "png");
  await Promise.all([
    storage.put(storageKeys.worksheetPdf(ws.id, "A4"), pdfA4, { contentType: "application/pdf" }),
    storage.put(storageKeys.worksheetPdf(ws.id, "LETTER"), pdfLetter, { contentType: "application/pdf" }),
    storage.put(previewKey, previews[0]!.png, { contentType: "image/png" }),
    ...previews.map((p, i) => storage.put(workbookPageKey(ws.id, i + 1), p.png, { contentType: "image/png" })),
  ]);
  for (const [paper, bytes] of [["A4", pdfA4], ["LETTER", pdfLetter]] as const) {
    await db.worksheetFile.upsert({
      where: { worksheetId_paperSize: { worksheetId: ws.id, paperSize: paper } },
      update: { fileKey: storageKeys.worksheetPdf(ws.id, paper), sizeBytes: bytes.byteLength },
      create: { worksheetId: ws.id, paperSize: paper, fileKey: storageKeys.worksheetPdf(ws.id, paper), sizeBytes: bytes.byteLength },
    });
  }
  await db.worksheet.update({ where: { id: ws.id }, data: { previewImageKey: previewKey } });

  const pack = await db.pack.upsert({
    where: { slug: w.slug },
    update: { title: `${w.title} workbook`, description: w.description, priceTier: "workbook", language: w.language, script: scriptFor(w.language), published: true },
    create: { slug: w.slug, title: `${w.title} workbook`, description: w.description, priceTier: "workbook", language: w.language, script: scriptFor(w.language), published: true, sortOrder: 50 },
  });
  await db.packItem.deleteMany({ where: { packId: pack.id } });
  await db.packItem.create({ data: { packId: pack.id, worksheetId: ws.id, position: 0 } });
  return { worksheetId: ws.id, packId: pack.id, pages: a4.length, bytes: pdfA4.byteLength };
}
