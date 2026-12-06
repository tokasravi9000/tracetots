import "server-only";
import { db } from "@/lib/db";
import { storage, storageKeys } from "@/lib/storage";
import { clearWorksheetImages } from "@/lib/worksheets/image";
import { generatorFor, runGenerator, type GenerateInput } from "@/lib/generators";
import type { Prisma } from "@/generated/prisma/client";

export const rebuildSelect = { id: true, slug: true, generationHash: true, generationParams: true, previewImageKey: true, files: { select: { id: true, paperSize: true, fileKey: true } } } as const;
type Row = Prisma.WorksheetGetPayload<{ select: typeof rebuildSelect }>;

/** Re-renders one generated sheet in place (same id, slug and storage keys). */
export async function rebuildSheet(w: Row) {
  const { section: sec, ...input } = w.generationParams as GenerateInput & { section: string };
  const gen = generatorFor(sec);
  if (!gen) throw new Error(`unknown section ${sec}`);
  const sheet = await runGenerator(gen, input);
  if (sheet.comboHash !== w.generationHash) throw new Error("inputs no longer match this sheet (hash changed); skipped");
  const a4 = w.files.find((f) => f.paperSize === "A4")?.fileKey ?? storageKeys.worksheetPdf(w.id, "A4");
  const letter = w.files.find((f) => f.paperSize === "LETTER")?.fileKey ?? storageKeys.worksheetPdf(w.id, "LETTER");
  await Promise.all([
    storage.put(a4, sheet.pdf, { contentType: "application/pdf" }),
    storage.put(letter, sheet.pdfLetter, { contentType: "application/pdf" }),
    storage.put(w.previewImageKey, sheet.previewPng, { contentType: "image/png" }),
    clearWorksheetImages(w.id), // redrawn on the next "Download as image"
  ]);
  await db.$transaction([
    db.worksheet.update({ where: { id: w.id }, data: { title: sheet.title, subtitle: sheet.subtitle, description: sheet.description, pageCount: sheet.pageCount, previewWidth: sheet.previewWidth, previewHeight: sheet.previewHeight } }),
    db.worksheetFile.updateMany({ where: { worksheetId: w.id, paperSize: "A4" }, data: { sizeBytes: sheet.pdf.byteLength } }),
    db.worksheetFile.updateMany({ where: { worksheetId: w.id, paperSize: "LETTER" }, data: { sizeBytes: sheet.pdfLetter.byteLength } }),
  ]);
  return sheet;
}
