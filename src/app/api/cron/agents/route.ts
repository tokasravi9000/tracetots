import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AGENTS } from "@/lib/agents/definitions";
import { previousRun } from "@/lib/agents/cron";
import { runAgent } from "@/lib/agents/run";

export const maxDuration = 300;

/**
 * Called every 15 minutes (vercel.json). Runs each enabled agent whose schedule
 * has come due since its last scheduled run. One agent failing never stops the others.
 */
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;
  if (!expected || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const settings = await db.agentSetting.findMany({ where: { enabled: true, schedule: { not: null } } });
  const ran: Record<string, string> = {};
  for (const s of settings) {
    if (!AGENTS.some((a) => a.key === s.agent)) continue;
    const due = previousRun(s.schedule!, now);
    if (!due) continue;
    const already = await db.agentRun.findFirst({ where: { agent: s.agent, trigger: "CRON", createdAt: { gte: due } }, select: { id: true } });
    if (already) continue;
    const r = await runAgent({ agent: s.agent, trigger: "CRON" });
    ran[s.agent] = r.ok ? r.status : r.reason;
  }
  return NextResponse.json({ ran });
}
