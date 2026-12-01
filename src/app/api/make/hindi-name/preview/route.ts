import { NextResponse } from "next/server";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { hindiNameSheet, maxHindiNameRows } from "@/lib/sheets/hindi-name";
import { outlineText } from "@/lib/sheets/text";
import { renderSvg } from "@/lib/sheets/render-svg";
import { hindiNameSheetSchema } from "@/lib/validation/makers";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";

/**
 * Live preview for the Hindi name maker (Devanagari needs server-side shaping).
 * Returns SVG only; no quota, no login. The name is not stored or logged.
 */
export async function POST(request: Request) {
  if (!(await rateLimit(`hindi-preview:${await getClientIp()}`, 300, 3600)).ok) {
    return NextResponse.json({ error: "Too many previews. Please wait a minute." }, { status: 429 });
  }
  const parsed = hindiNameSheetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the name." }, { status: 400 });
  await ensureShaper();
  const { name, paper, size, rows } = parsed.data;
  const doc = hindiNameSheet(paper, name, { size, rows: Math.min(rows, maxHindiNameRows(paper, size)) });
  return new NextResponse(renderSvg(outlineText(doc), { pixelWidth: 700 }), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store", "X-Max-Rows": String(maxHindiNameRows(paper, size)) },
  });
}
