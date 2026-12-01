import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { checkLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { paperSchema } from "@/lib/validation/makers";
import { canDownloadWorksheet, getEntitlements } from "@/lib/billing/entitlements";

/**
 * POST /api/worksheets/<id>/download  { paper: "A4" | "LETTER" }
 * Requires a session. Premium sheets need Premium/School or an owned pack (checked HERE,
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
  const body = (await request.json().catch(() => ({}))) as { paper?: unknown };
  const paper = paperSchema.catch(user.paperSize).parse(body.paper);

  const sheet = await db.worksheet.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true, slug: true, isPremium: true, files: { select: { paperSize: true, fileKey: true } } },
  });
  if (!sheet) return NextResponse.json({ error: "We couldn’t find that sheet." }, { status: 404 });
  const ent = await getEntitlements(user.id);
  if (!(await canDownloadWorksheet(ent, sheet))) {
    return NextResponse.json({ error: "This is a Premium sheet.", upgrade: true }, { status: 402 });
  }
  const file = sheet.files.find((f) => f.paperSize === paper) ?? sheet.files[0];
  if (!file) return NextResponse.json({ error: "This sheet has no file yet." }, { status: 404 });

  await db.$transaction([
    db.download.create({
      data: { userId: user.id, worksheetId: sheet.id, kind: "LIBRARY", paperSize: file.paperSize },
    }),
    db.worksheet.update({ where: { id: sheet.id }, data: { downloadCount: { increment: 1 } } }),
  ]);

  const url = await storage.signedUrl(file.fileKey, {
    expiresIn: 120,
    downloadName: `${sheet.slug}-${file.paperSize.toLowerCase()}.pdf`,
  });
  return NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } });
}
