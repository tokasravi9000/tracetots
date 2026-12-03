import { db } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import { checkLimit } from "@/lib/rate-limit";

/**
 * POST /api/worksheets/<id>/view: counts one page view (sent by ViewPing, once per tab).
 * No cookies, no user id, nothing personal: only Worksheet.viewCount goes up.
 * Rate-limited per IP so a script can't inflate the numbers much.
 */
export async function POST(_request: Request, { params }: RouteContext<"/api/worksheets/[id]/view">) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/.test(id)) return new Response(null, { status: 204 });
  if ((await checkLimit("view", await getClientIp())).ok) {
    await db.worksheet.updateMany({ where: { id, status: "PUBLISHED" }, data: { viewCount: { increment: 1 } } });
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
