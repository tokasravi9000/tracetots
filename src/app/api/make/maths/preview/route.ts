import { NextResponse } from "next/server";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { outlineText } from "@/lib/sheets/text";
import { renderSvg } from "@/lib/sheets/render-svg";
import { buildMathsSheet } from "@/lib/sheets/maths-sheet";
import { toSheetOptions } from "@/lib/maths/options";
import { mathsSheetSchema } from "@/lib/validation/makers";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";

/**
 * Preview for sheets with Hindi instructions: Devanagari has to be shaped on the server
 * (HarfBuzz). English sheets are previewed in the browser. No login, no quota.
 */
export async function POST(request: Request) {
  if (!(await rateLimit(`maths-preview:${await getClientIp()}`, 300, 3600)).ok) {
    return NextResponse.json({ error: "Too many previews. Please wait a minute." }, { status: 429 });
  }
  const parsed = mathsSheetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the options." }, { status: 400 });
  await ensureShaper();
  const { pages, answers } = buildMathsSheet(toSheetOptions(parsed.data));
  const svg = (doc: (typeof pages)[number]) => renderSvg(outlineText(doc), { pixelWidth: 800 });
  return NextResponse.json({ pages: pages.map(svg), answers: svg(answers) }, { headers: { "Cache-Control": "no-store" } });
}
