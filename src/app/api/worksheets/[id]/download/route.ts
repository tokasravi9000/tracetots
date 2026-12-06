import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { checkLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { recordDownloads } from "@/lib/worksheets/downloads";
import { paperSchema } from "@/lib/validation/makers";
import { canDownloadWorksheet, getEntitlements } from "@/lib/billing/entitlements";
import { worksheetImageKey } from "@/lib/worksheets/image";

/**
 * POST /api/worksheets/<id>/download  { paper: "A4" | "LETTER", format?: "pdf" | "png" }
 * Requires a session. "png" is the "Download as image" file (one-page template sheets only). Premium sheets need Premium/School or an owned pack (checked HERE,
 * on the server). Records the download and returns a 2-minute signed URL.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/worksheets/[id]/download">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to download." }, { status: 401 });
  if (!user.emailVerified) return NextResponse.json({ error: "Please confirm your email first." }, { status: 403 });
  if (!(await checkLimit("download", user.id)).ok) {
    return NextResponse.json(
      { error: "That’s a lot of downloads! Please wait a little and try again." },
      { status: 429 },
    );
  }

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { paper?: unknown; format?: unknown };
  const paper = paperSchema.catch(user.paperSize).parse(body.paper);
  const asImage = body.format === "png";

  const sheet = await db.worksheet.findFirst({
    where: { id, status: "PUBLISHED" },
    select: {
      id: true,
      slug: true,
      isPremium: true,
      source: true,
      pageCount: true,
      generationParams: true,
      generationHash: true,
      files: { select: { paperSize: true, fileKey: true } },
    },
  });
  if (!sheet) return NextResponse.json({ error: "We couldn’t find that sheet." }, { status: 404 });
  const ent = await getEntitlements(user.id);
  if (!(await canDownloadWorksheet(ent, sheet))) {
    return NextResponse.json({ error: "This is a Premium sheet.", upgrade: true }, { status: 402 });
  }
  const file = sheet.files.find((f) => f.paperSize === paper) ?? sheet.files[0];
  if (!file) return NextResponse.json({ error: "This sheet has no file yet." }, { status: 404 });

  // Made before the download is counted, so a sheet that can't be drawn isn't recorded.
  const imageKey = asImage ? await worksheetImageKey(sheet, file.paperSize) : null;
  if (asImage && !imageKey) {
    return NextResponse.json({ error: "This sheet can only be downloaded as a PDF." }, { status: 404 });
  }

  await recordDownloads(user, [{ worksheetId: sheet.id, kind: "LIBRARY", paperSize: file.paperSize }]);

  const url = await storage.signedUrl(imageKey ?? file.fileKey, {
    expiresIn: 120,
    downloadName: `${sheet.slug}-${file.paperSize.toLowerCase()}.${imageKey ? "png" : "pdf"}`,
  });
  return NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } });
}
