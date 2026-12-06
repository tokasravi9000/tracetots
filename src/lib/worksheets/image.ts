import "server-only";
import { storage, storageKeys } from "@/lib/storage";
import { generatorFor } from "@/lib/generators";
import { comboHash, paperDoc, specReviewed } from "@/lib/generators/common";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { sheetPng } from "@/lib/sheets/preview";
import type { GenerateInput } from "@/lib/generators/types";
import { canDownloadImage, type ImageSource } from "./image-rules";

/**
 * "Download as image": a clean PNG of a one-page template sheet, drawn from the same
 * page as its PDF (same generator, inputs and paper; US spelling on Letter).
 * Made on the first request, then kept in storage next to the PDF.
 */

/** 200 dpi: sharp when printed, small enough for phones (A4 ≈ 1654 × 2339 px). */
export const IMAGE_DPI = 200;

/**
 * Storage key of the sheet's PNG, making it first if needed. Null when the sheet can't be
 * redrawn exactly as published: unknown section, changed inputs, unreviewed content or a failed check.
 */
export async function worksheetImageKey(
  w: ImageSource & { id: string; generationHash: string | null },
  paper: "A4" | "LETTER",
): Promise<string | null> {
  if (!canDownloadImage(w)) return null;
  const key = storageKeys.worksheetImage(w.id, paper);
  if (await storage.get(key)) return key;

  const { section, ...input } = w.generationParams as GenerateInput & { section: string };
  const gen = generatorFor(section);
  if (!gen || comboHash(section, input) !== w.generationHash) return null;
  await ensureShaper(); // Hindi text is shaped with HarfBuzz
  await gen.prepare?.();
  const spec = gen.spec(input);
  if (!specReviewed(spec)) return null;
  const doc = paperDoc(gen, spec, paper);
  if (gen.check?.(doc).length) return null;

  await storage.put(key, sheetPng(doc, IMAGE_DPI).png, { contentType: "image/png" });
  return key;
}

/** Drops stored PNGs so they are redrawn next time (after a sheet is rebuilt). */
export async function clearWorksheetImages(worksheetId: string) {
  await Promise.all((["A4", "LETTER"] as const).map((p) => storage.delete(storageKeys.worksheetImage(worksheetId, p))));
}
