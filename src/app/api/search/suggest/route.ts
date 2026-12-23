import { NextResponse } from "next/server";
import { checkLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { getRegion } from "@/lib/region/server";
import { regionLanguages, showsHindi } from "@/lib/region";
import { getTaxonomy, suggestWorksheets } from "@/lib/worksheets/queries";
import { buildPageIndex, matchPages } from "@/lib/search/pages";

export type SuggestSheet = { id: string; slug: string; title: string; sub: string; language: string };
export type SuggestResponse = { pages: { href: string; label: string; sub: string }[]; sheets: SuggestSheet[] };

/**
 * GET /api/search/suggest?q=snow: pages and sheets for the search box while someone types.
 * The search text is never logged or stored (parents may type a child's name).
 */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  const empty: SuggestResponse = { pages: [], sheets: [] };
  if (q.length < 2) return NextResponse.json(empty);
  if (!(await checkLimit("suggest", await getClientIp())).ok) {
    return NextResponse.json(empty, { status: 429 });
  }
  const region = await getRegion();
  const [taxonomy, sheets] = await Promise.all([getTaxonomy(), suggestWorksheets(q, regionLanguages(region.code), 5)]);
  const pages = matchPages(q, buildPageIndex(taxonomy, { hindi: showsHindi(region.code) }), 4);
  const body: SuggestResponse = {
    pages: pages.map(({ href, label, sub }) => ({ href, label, sub })),
    sheets: sheets.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      sub: [s.sectionName ?? s.categoryName, s.ageLabel].filter(Boolean).join(" · "),
      language: s.language,
    })),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, max-age=60" } });
}
