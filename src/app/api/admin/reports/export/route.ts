import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { parseFilters } from "@/lib/reports/filters";
import { EXPORTS, exportFilename, exportStream, type ExportName } from "@/lib/reports/export";

/**
 * GET /api/admin/reports/export?report=<name>&dim=<dimension>&<the page's filters>
 * Every row that matches the filters (not just the page on screen), as CSV. Admins only:
 * anyone else gets a 404, as if the route didn't exist.
 */
export async function GET(request: NextRequest) {
  if ((await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const sp = Object.fromEntries(request.nextUrl.searchParams);
  const name = EXPORTS.find((e) => e === sp.report) as ExportName | undefined;
  if (!name) return NextResponse.json({ error: "Unknown report." }, { status: 400 });
  const f = parseFilters(sp);
  const dim = typeof sp.dim === "string" ? sp.dim : null;
  return new NextResponse(exportStream(name, f, dim), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename(name, f, dim)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
