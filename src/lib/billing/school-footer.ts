import "server-only";
import { storage } from "@/lib/storage";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { imageInfo } from "@/lib/sheets/preview";
import type { Entitlements } from "./entitlements";

/** Adds "Name of school" (and its logo) to the bottom-left of a sheet for School members. */
export async function applySchoolFooter(docs: SheetDoc[], school: Entitlements["school"]) {
  if (!school?.showInFooter) return;
  let logoSvg: string | null = null;
  if (school.logoKey) {
    const bytes = await storage.get(school.logoKey);
    const info = bytes ? imageInfo(bytes) : null;
    if (bytes && info) {
      const href = `data:${info.mime};base64,${Buffer.from(bytes).toString("base64")}`;
      logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${info.width} ${info.height}" width="${info.width}" height="${info.height}"><image href="${href}" width="${info.width}" height="${info.height}"/></svg>`;
    }
  }
  for (const doc of docs) {
    const y = doc.height - 34;
    if (logoSvg) doc.items.push({ type: "image", svg: logoSvg, x: 40, y, w: 20, h: 20 });
    doc.items.push({ type: "text", text: school.name.slice(0, 60), x: logoSvg ? 64 : 40, y: y + 14, size: 8.5, color: INK.muted });
  }
}
