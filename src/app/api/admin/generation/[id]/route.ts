import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { jobSummary, processNextBatch } from "@/lib/generation/runner";

async function admin() {
  return (await getCurrentUser())?.role === "ADMIN";
}

/** Job status for the progress bar. */
export async function GET(_req: Request, { params }: RouteContext<"/api/admin/generation/[id]">) {
  if (!(await admin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const job = await db.generationJob.findUnique({ where: { id: (await params).id } });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(jobSummary(job), { headers: { "Cache-Control": "no-store" } });
}

/**
 * Runs one batch now. The admin progress page calls this in a loop while it is open,
 * so jobs also finish locally where there is no cron.
 */
export async function POST(_req: Request, { params }: RouteContext<"/api/admin/generation/[id]">) {
  if (!(await admin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const result = await processNextBatch((await params).id);
  if (result.processed) {
    revalidateTag("worksheets", "max");
    revalidateTag("taxonomy", "max");
  }
  if (!result.job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { ...jobSummary(result.job), busy: result.busy },
    { headers: { "Cache-Control": "no-store" } },
  );
}
