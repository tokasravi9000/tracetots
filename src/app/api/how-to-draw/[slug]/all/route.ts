import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { checkLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { recordDownloads } from "@/lib/worksheets/downloads";
import { FORMAT_KEYS } from "@/lib/generators/how-to-draw";

/** Every published format of one drawing as one PDF. Premium only. */
export async function GET(request: Request, { params }: RouteContext<"/api/how-to-draw/[slug]/all">) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL(`/login?callbackUrl=/how-to-draw/${slug}`, request.url));
  if (!(await getEntitlements(user.id)).premium) return NextResponse.redirect(new URL("/pricing", request.url));
  if (!(await checkLimit("download", user.id)).ok) return new NextResponse("Too many downloads, please wait a little.", { status: 429 });
  const paper = new URL(request.url).searchParams.get("paper") === "LETTER" ? "LETTER" : "A4";
  const sheets = await db.worksheet.findMany({
    where: { status: "PUBLISHED", section: { slug: "how-to-draw" }, generationParams: { path: ["theme"], equals: slug } },
    select: { id: true, generationParams: true, files: { where: { paperSize: paper }, select: { fileKey: true } } },
  });
  if (!sheets.length) return new NextResponse("Not found", { status: 404 });
  sheets.sort((a, b) => FORMAT_KEYS.indexOf((a.generationParams as { variant: never }).variant) - FORMAT_KEYS.indexOf((b.generationParams as { variant: never }).variant));
  const out = await PDFDocument.create();
  out.setTitle(`TraceTots: how to draw ${slug.replace(/-/g, " ")}`);
  for (const s of sheets) {
    const bytes = s.files[0] ? await storage.get(s.files[0].fileKey) : null;
    if (!bytes) continue;
    const src = await PDFDocument.load(bytes);
    for (const p of await out.copyPages(src, src.getPageIndices())) out.addPage(p);
  }
  await recordDownloads(user, sheets.map((s) => ({ worksheetId: s.id, kind: "LIBRARY" as const, paperSize: paper })));
  return new NextResponse(new Uint8Array(await out.save()), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="tracetots-how-to-draw-${slug}-${paper.toLowerCase()}.pdf"`, "Cache-Control": "private, no-store" },
  });
}
