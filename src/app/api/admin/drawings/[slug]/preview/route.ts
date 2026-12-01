import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { loadDrawings } from "@/lib/drawings/data";
import { drawSteps } from "@/lib/drawings/render";
import { buildDrawingPage, FORMAT_KEYS, formatAges, type DrawFormat } from "@/lib/generators/how-to-draw";
import { createDoc } from "@/lib/sheets/doc";
import { renderSvg } from "@/lib/sheets/render-svg";
import { ensureShaper } from "@/lib/sheets/devanagari";

/**
 * Admin preview of a drawing: ?format=steps|… renders that sheet; ?step=N one step
 * (earlier steps grey, new lines black); ?step=0 the finished drawing. SVG, no caching.
 */
export async function GET(request: Request, { params }: RouteContext<"/api/admin/drawings/[slug]/preview">) {
  if ((await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const { slug } = await params;
  const d = (await loadDrawings(true)).find((x) => x.slug === slug);
  if (!d) return new NextResponse(null, { status: 404 });
  const q = new URL(request.url).searchParams;
  const format = q.get("format") as DrawFormat | null;
  const paper = q.get("paper") === "LETTER" ? "LETTER" : "A4";
  await ensureShaper();
  let svg: string;
  if (format && FORMAT_KEYS.includes(format)) {
    if (!formatAges(d, format).length) return new NextResponse("Not made for this drawing", { status: 404 });
    svg = renderSvg(buildDrawingPage(d, format, paper), { pixelWidth: 600 });
  } else {
    const step = Math.max(0, Math.min(d.steps.length, Number(q.get("step") ?? 0)));
    const doc = createDoc("A4", d.slug);
    Object.assign(doc, { width: 220, height: 220 });
    drawSteps(doc, d, 10, 10, 200, step ? { kind: "step", upto: step } : { kind: "finished" });
    svg = renderSvg(doc, { pixelWidth: 220 });
  }
  return new NextResponse(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}
