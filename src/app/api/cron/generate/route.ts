import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { jobSummary, processNextBatch } from "@/lib/generation/runner";

/**
 * Processes the next batch (20 sheets) of the oldest unfinished generation job.
 * Called every minute by Vercel Cron (vercel.json) with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;
  if (!expected || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await processNextBatch();
  if (result.processed) {
    revalidateTag("worksheets", "max");
    revalidateTag("taxonomy", "max");
  }
  return NextResponse.json({ processed: result.processed, job: result.job ? jobSummary(result.job) : null });
}
