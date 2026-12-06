import "server-only";
import { NextResponse } from "next/server";
import { zipSync } from "fflate";
import type { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { checkLimit } from "@/lib/rate-limit";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { sheetPng } from "@/lib/sheets/preview";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { IMAGE_DPI } from "@/lib/worksheets/image";
import type { SheetDoc } from "@/lib/sheets/doc";
import type { DownloadKind } from "@/generated/prisma/enums";
import { consumeMakerQuota, getEntitlements, refundMakerQuota } from "@/lib/billing/entitlements";
import { applySchoolFooter } from "@/lib/billing/school-footer";
import { recordDownloads } from "@/lib/worksheets/downloads";

/**
 * Shared handler for the sheet makers: checks login, rate limit and the monthly
 * Free-plan quota (atomically, on the server), validates,
 * renders the PDF in memory and returns it. With `?as=png` it returns the pages
 * as PNG images instead (one PNG, or a ZIP of one PNG per page); counted the same way. Nothing typed by the user is stored
 * or logged; we only record that a sheet of this kind was made.
 */
export async function makerResponse<S extends z.ZodType>(
  request: Request,
  schema: S,
  kind: Extract<DownloadKind, "NAME_TRACING" | "COUNTING" | "MATHS">,
  /** `more`: extra pages after the sheet (e.g. the maths answer key); `pageNames`: image file names, one per page, without ".png". */
  build: (input: z.infer<S>) => Built,
) {
  const asImage = new URL(request.url).searchParams.get("as") === "png";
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
  let file: { bytes: Uint8Array; type: string; name: string };
  let built: Built;
  try {
    built = build(parsed.data);
    const pages = [built.doc, ...(built.more ?? [])];
    await applySchoolFooter(pages, ent.school);
    file = asImage
      ? await images(pages, built)
      : { bytes: await renderPdf(pages, { title: built.doc.title }), type: "application/pdf", name: built.filename };
  } catch (e) {
    await refundMakerQuota(user.id, kind); // don't charge a sheet that wasn't made
    throw e;
  }
  const { doc } = built;
  await recordDownloads(user, [{ kind, paperSize: doc.paper }]);
  const remaining = ent.makerLimit === null ? null : Math.max(0, ent.makerLimit - ent.makerUsed[kind] - 1);

  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "Cache-Control": "no-store",
      ...(remaining !== null ? { "X-Free-Sheets-Left": String(remaining) } : {}),
    },
  });
}

type Built = { doc: SheetDoc; filename: string; more?: SheetDoc[]; pageNames?: string[] };

/** The pages as clean PNGs (same drawing as the PDF): one PNG, or a ZIP with one PNG per page. */
async function images(pages: SheetDoc[], built: Built) {
  await ensureShaper(); // Hindi text is shaped with HarfBuzz
  const base = built.filename.replace(/\.pdf$/, "");
  const name = (i: number) => `${base}-${built.pageNames?.[i] ?? `page-${i + 1}`}.png`;
  if (pages.length === 1) return { bytes: sheetPng(pages[0]!, IMAGE_DPI).png, type: "image/png", name: `${base}.png` };
  const files = Object.fromEntries(pages.map((p, i) => [name(i), sheetPng(p, IMAGE_DPI).png]));
  return { bytes: zipSync(files, { level: 0 }), type: "application/zip", name: `${base}.zip` };
}
