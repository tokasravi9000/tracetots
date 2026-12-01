"use server";

import { after } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { agentDef } from "./definitions";
import { isValidCron } from "./cron";
import { executeRun, startRun } from "./run";

type R = { ok: boolean; message?: string; runId?: string };
const admin = async () => {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
};

const settingSchema = z.object({
  agent: z.string(),
  enabled: z.boolean(),
  schedule: z.string().trim().max(60).optional().default(""),
  maxRunsPerDay: z.coerce.number().int().min(0).max(1000),
});

export async function saveAgentSettingAction(input: unknown): Promise<R> {
  if (!(await admin())) return { ok: false, message: "Admins only." };
  const parsed = settingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  const { agent, enabled, schedule, maxRunsPerDay } = parsed.data;
  if (!agentDef(agent)) return { ok: false, message: "Unknown agent." };
  if (schedule && !isValidCron(schedule)) return { ok: false, message: "Schedule must be a 5-part cron expression in UTC, e.g. 0 4 * * *" };
  await db.agentSetting.upsert({
    where: { agent },
    update: { enabled, schedule: schedule || null, maxRunsPerDay },
    create: { agent, enabled, schedule: schedule || null, maxRunsPerDay },
  });
  return { ok: true, message: enabled ? "Saved. The agent is on." : "Saved. The agent is off." };
}

/** "Run now": the run row is created straight away; the work continues after the response. */
export async function runAgentNowAction(agent: unknown): Promise<R> {
  const me = await admin();
  if (!me) return { ok: false, message: "Admins only." };
  if (typeof agent !== "string") return { ok: false };
  const opts = { agent, trigger: "MANUAL" as const, userId: me.id };
  const started = await startRun(opts);
  if (!started.ok) return { ok: false, message: started.message, runId: started.runId ?? undefined };
  after(() => executeRun(started.runId, started.def, opts));
  return { ok: true, runId: started.runId, message: "Started." };
}

/** Close an agent's draft task (done or dismissed). */
export async function setAgentTaskStatusAction(input: unknown): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return { ok: false, message: "Admins only." };
  const p = z.object({ id: z.string().max(40), status: z.enum(["DONE", "DISMISSED", "OPEN"]) }).safeParse(input);
  if (!p.success) return { ok: false, message: "Bad request." };
  await db.agentTask.update({ where: { id: p.data.id }, data: { status: p.data.status } });
  return { ok: true, message: p.data.status === "DONE" ? "Marked done." : p.data.status === "DISMISSED" ? "Dismissed." : "Reopened." };
}
