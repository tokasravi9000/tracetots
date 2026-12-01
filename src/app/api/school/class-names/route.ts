import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements, currentPeriod } from "@/lib/billing/entitlements";
import { applySchoolFooter } from "@/lib/billing/school-footer";
import { checkLimit } from "@/lib/rate-limit";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { cleanName, nameTracingSheet } from "@/lib/sheets/templates";
import { LIMITS } from "@/config/pricing";

const schema = z.object({
  names: z.array(z.string().max(40)).min(1).max(LIMITS.classNamesMax),
  size: z.enum(["small", "medium", "large"]),
  rows: z.number().int().min(2).max(12),
  letterCase: z.enum(["as-typed", "upper"]),
  paper: z.enum(["A4", "LETTER"]),
});

/**
 * Class name tracing (School plan): one PDF, one page per child.
 * Names are only used to draw the pages. They are not stored or logged.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const ent = await getEntitlements(user.id);
  if (ent.plan !== "SCHOOL") return NextResponse.json({ error: "Class name sheets are part of the School plan.", upgrade: true }, { status: 402 });
  if (!(await checkLimit("download", user.id)).ok) return NextResponse.json({ error: "Please wait a little and try again." }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: `Add between 1 and ${LIMITS.classNamesMax} names.` }, { status: 400 });

  const names = parsed.data.names.map(cleanName).filter(Boolean);
  if (!names.length) return NextResponse.json({ error: "None of those names can be written with English letters yet." }, { status: 400 });
  const docs = names.map((n) => nameTracingSheet(parsed.data.paper, n, parsed.data));
  await applySchoolFooter(docs, ent.school);
  const pdf = await renderPdf(docs, { title: "Class name tracing" });
  await db.usageCounter.upsert({
    where: { userId_kind_period: { userId: user.id, kind: "CLASS_NAMES", period: currentPeriod() } },
    update: { count: { increment: names.length } },
    create: { userId: user.id, kind: "CLASS_NAMES", period: currentPeriod(), count: names.length },
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="tracetots-class-names.pdf"`, "Cache-Control": "no-store", "X-Pages": String(names.length) },
  });
}
