import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth/dal";

/**
 * Admin-only: opens a worksheet's PDF in the browser, whatever its status
 * (draft, pending review, rejected, published). Not counted as a download.
 *   /api/admin/worksheets/<id>/pdf?paper=A4|LETTER
 */
export async function GET(request: Request, { params }: RouteContext<"/api/admin/worksheets/[id]/pdf">) {
  if ((await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const { id } = await params;
  const paper = new URL(request.url).searchParams.get("paper") === "LETTER" ? "LETTER" : "A4";
  const file = await db.worksheetFile.findFirst({ where: { worksheetId: id, paperSize: paper }, select: { fileKey: true, worksheet: { select: { slug: true } } } });
  if (!file) return new NextResponse("No PDF for this paper size.", { status: 404 });
  const body = await storage.get(file.fileKey);
  if (!body) return new NextResponse("The PDF file is missing from storage.", { status: 404 });
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file.worksheet.slug}-${paper.toLowerCase()}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
