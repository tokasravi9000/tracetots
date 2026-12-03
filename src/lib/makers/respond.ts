import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { checkLimit } from "@/lib/rate-limit";
import { renderPdf } from "@/lib/sheets/render-pdf";
import type { SheetDoc } from "@/lib/sheets/doc";
import type { DownloadKind } from "@/generated/prisma/enums";
import { consumeMakerQuota, getEntitlements, refundMakerQuota } from "@/lib/billing/entitlements";
import { applySchoolFooter } from "@/lib/billing/school-footer";
import { recordDownloads } from "@/lib/worksheets/downloads";

/**
 * Shared handler for the sheet makers: checks login, rate limit and the monthly
 * Free-plan quota (atomically, on the server), validates,
 * renders the PDF in memory and returns it. Nothing typed by the user is stored
 * or logged; we only record that a sheet of this kind was made.
 */
export async function makerResponse<S extends z.ZodType>(
  request: Request,
  schema: S,
  kind: Extract<DownloadKind, "NAME_TRACING" | "COUNTING">,
  build: (input: z.infer<S>) => { doc: SheetDoc; filename: string },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to download." }, { status: 401 });
  if (!(await checkLimit("download", user.id)).ok) {
    return NextResponse.json({ error: "You’ve made a lot of sheets! Please wait a little." }, { status: 429 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the options and try again." }, { status: 400 });

  const ent = await getEntitlements(user.id);
  if (!(await consumeMakerQuota(user.id, kind, ent.makerLimit))) {
    return NextResponse.json(
      { error: `You’ve used your ${ent.makerLimit} free sheets this month.`, upgrade: true, limit: ent.makerLimit },
      { status: 402 },
    );
  }
  let pdf: Uint8Array;
  let built: { doc: SheetDoc; filename: string };
  try {
    built = build(parsed.data);
    await applySchoolFooter([built.doc], ent.school);
    pdf = await renderPdf([built.doc], { title: built.doc.title });
  } catch (e) {
    await refundMakerQuota(user.id, kind); // don't charge a sheet that wasn't made
    throw e;
  }
  const { filename, doc } = built;
  await recordDownloads(user, [{ kind, paperSize: doc.paper }]);
  const remaining = ent.makerLimit === null ? null : Math.max(0, ent.makerLimit - ent.makerUsed[kind] - 1);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      ...(remaining !== null ? { "X-Free-Sheets-Left": String(remaining) } : {}),
    },
  });
}
