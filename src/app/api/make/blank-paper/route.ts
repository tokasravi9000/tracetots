import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { applySchoolFooter } from "@/lib/billing/school-footer";
import { checkLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { blankPaperSheet } from "@/lib/sheets/blank-paper";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { blankPaperSchema } from "@/lib/validation/makers";

/**
 * Blank handwriting paper PDF. Free for everyone, no account and no monthly quota
 * (there is nothing personal on it); rate-limited per IP. Not recorded as a download.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!(await checkLimit("blankPaper", user?.id ?? `ip:${await getClientIp()}`)).ok) {
    return NextResponse.json({ error: "You’ve made a lot of sheets! Please wait a little." }, { status: 429 });
  }
  const parsed = blankPaperSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the options and try again." }, { status: 400 });

  const { paper, ...options } = parsed.data;
  const doc = blankPaperSheet(paper, options);
  if (user) await applySchoolFooter([doc], (await getEntitlements(user.id)).school);
  const pdf = await renderPdf([doc], { title: doc.title });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tracetots-handwriting-paper-${options.size}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
