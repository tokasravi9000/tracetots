import "server-only";
import { db } from "@/lib/db";
import { AGENTS, agentDef } from "./definitions";

export const startOfDay = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const startOfMonth = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));

/** The agent's settings row, created with the agent's defaults (switched off) on first use. */
export async function getSetting(agent: string) {
  const def = agentDef(agent);
  if (!def) throw new Error(`Unknown agent ${agent}`);
  return db.agentSetting.upsert({
    where: { agent },
    update: {},
    create: { agent, enabled: false, schedule: def.defaultSchedule, maxRunsPerDay: def.defaultMaxRunsPerDay },
  });
}

/** Runs that count against the daily limit (skipped ones don't). */
export const runsToday = (agent: string) => db.agentRun.count({ where: { agent, status: { not: "SKIPPED" }, createdAt: { gte: startOfDay() } } });

/** Live numbers for the admin list and the docs "LIVE" box. */
export async function agentStatus(agent: string) {
  const [setting, today, month, last] = await Promise.all([
    getSetting(agent),
    runsToday(agent),
    db.agentRun.count({ where: { agent, status: { not: "SKIPPED" }, createdAt: { gte: startOfMonth() } } }),
    db.agentRun.findFirst({ where: { agent }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, createdAt: true, error: true } }),
  ]);
  return { setting, runsToday: today, runsMonth: month, last };
}

export const allAgentStatus = () => Promise.all(AGENTS.map(async (a) => ({ def: a, ...(await agentStatus(a.key)) })));
