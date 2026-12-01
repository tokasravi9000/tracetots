import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { storage } from "@/lib/storage";
import { PREVIEW_PAGES, WORKBOOK_SECTION, workbookPageKey } from "@/lib/workbooks/save";

/** Watermarked preview of one of the first pages of a published workbook: /api/workbooks/<sheetId>/pages/<1-3>. */
export async function GET(_request: Request, { params }: RouteContext<"/api/workbooks/[id]/pages/[n]">) {
  const { id, n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 1 || page > PREVIEW_PAGES) return new NextResponse(null, { status: 404 });
  const sheet = await db.worksheet.findFirst({ where: { id, status: "PUBLISHED", section: { slug: WORKBOOK_SECTION } }, select: { id: true } });
  if (!sheet) return new NextResponse(null, { status: 404 });
  const key = workbookPageKey(sheet.id, page);
  const cache = "public, max-age=3600, stale-while-revalidate=86400";
  if (env.STORAGE_DRIVER === "s3") return NextResponse.redirect(await storage.signedUrl(key, { expiresIn: 3600 }), { headers: { "Cache-Control": "public, max-age=3000" } });
  const body = await storage.get(key);
  if (!body) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": "image/png", "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });
}
