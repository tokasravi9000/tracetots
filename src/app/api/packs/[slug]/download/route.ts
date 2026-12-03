import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { checkLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { recordDownloads } from "@/lib/worksheets/downloads";

/** The whole pack as one PDF. Owners and Premium/School members only (checked here). */
export async function GET(request: Request, { params }: RouteContext<"/api/packs/[slug]/download">) {
  const user = await getCurrentUser();
  const { slug } = await params;
  if (!user) return NextResponse.redirect(new URL(`/login?callbackUrl=/packs/${slug}`, request.url));
  const pack = await db.pack.findFirst({
    where: { slug, published: true },
    include: { items: { orderBy: { position: "asc" }, include: { worksheet: { select: { id: true, status: true, files: true } } } } },
  });
  if (!pack) return new NextResponse("Not found", { status: 404 });
  const ent = await getEntitlements(user.id);
  if (!ent.premium && !ent.ownedPackIds.includes(pack.id)) return NextResponse.redirect(new URL(`/packs/${slug}`, request.url));
  if (!(await checkLimit("download", user.id)).ok) return new NextResponse("Too many downloads, please wait a little.", { status: 429 });

  const paper = new URL(request.url).searchParams.get("paper") === "LETTER" ? "LETTER" : "A4";
  const out = await PDFDocument.create();
  out.setTitle(`TraceTots: ${pack.title}`);
  for (const item of pack.items) {
    if (item.worksheet.status !== "PUBLISHED") continue;
    const file = item.worksheet.files.find((f) => f.paperSize === paper) ?? item.worksheet.files[0];
    const bytes = file ? await storage.get(file.fileKey) : null;
    if (!bytes) continue;
    const src = await PDFDocument.load(bytes);
    for (const p of await out.copyPages(src, src.getPageIndices())) out.addPage(p);
  }
  await recordDownloads(user, pack.items.filter((i) => i.worksheet.status === "PUBLISHED").map((i) => ({ worksheetId: i.worksheet.id, kind: "LIBRARY" as const, paperSize: paper })));
  return new NextResponse(new Uint8Array(await out.save()), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="tracetots-${pack.slug}-${paper.toLowerCase()}.pdf"`, "Cache-Control": "private, no-store" },
  });
}
