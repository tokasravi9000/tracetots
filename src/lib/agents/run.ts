import "server-only";
import { db } from "@/lib/db";
import { getEntitlements } from "@/lib/billing/entitlements";
import { agentDef } from "./definitions";
import { getTool, toolsForAgent } from "./registry";
import { checkOutput } from "./safety";
import { getSetting, runsToday, startOfDay } from "./settings";
import type { AgentDef, CallTool, ToolContext, Trigger } from "./types";

export type RunOptions = {
  agent: string;
  input?: unknown;
  userId?: string | null;
  trigger: Trigger;
  /** Override the agent's step limit (lower only). */
  maxSteps?: number;
  /** CLI only: run even when the agent is switched off. Never bypasses the daily limit. */
  ignoreDisabled?: boolean;
  /** Tests only: replacement logic. */
  logic?: AgentDef["run"];
};

export type RunResult =
  | { ok: true; runId: string; status: "SUCCEEDED" | "FAILED"; output: string | null; error: string | null; result: Record<string, unknown> }
  | { ok: false; runId: string | null; reason: "unknown-agent" | "disabled" | "limit" | "user-limit" | "error"; message: string };

class ToolError extends Error {}
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}… [cut, ${s.length} chars]` : s);
const json = (v: unknown) => JSON.parse(JSON.stringify(v ?? null)) as object;

/** Checks the switch and the daily limits, then creates the run row. */
export async function startRun(opts: RunOptions): Promise<{ ok: true; runId: string; def: AgentDef } | Extract<RunResult, { ok: false }>> {
  const def = agentDef(opts.agent);
  if (!def) return { ok: false, runId: null, reason: "unknown-agent", message: `Unknown agent "${opts.agent}".` };
  const setting = await getSetting(def.key);
  const base = { agent: def.key, trigger: opts.trigger, userId: opts.userId ?? null, inputSummary: def.summarize(opts.input) };
  if (!setting.enabled && !opts.ignoreDisabled) return { ok: false, runId: null, reason: "disabled", message: `${def.name} is switched off in /admin/agents.` };
  if ((await runsToday(def.key)) >= setting.maxRunsPerDay) {
    const run = await db.agentRun.create({ data: { ...base, status: "SKIPPED", error: `Daily limit of ${setting.maxRunsPerDay} runs reached.`, finishedAt: new Date() } });
    return { ok: false, runId: run.id, reason: "limit", message: "Daily limit reached. Try again tomorrow." };
  }
  if (opts.userId && def.userDailyLimit) {
    const ent = await getEntitlements(opts.userId);
    const limit = def.userDailyLimit[ent.plan];
    const used = await db.agentRun.count({ where: { agent: def.key, userId: opts.userId, status: { not: "SKIPPED" }, createdAt: { gte: startOfDay() } } });
    if (used >= limit) return { ok: false, runId: null, reason: "user-limit", message: `You've used today's ${limit} ${limit === 1 ? "go" : "goes"}. Try again tomorrow.` };
  }
  const run = await db.agentRun.create({ data: { ...base, input: opts.input === undefined ? undefined : json(opts.input) } });
  return { ok: true, runId: run.id, def };
}

/** Runs an agent with logging and the safety filter. Never throws; failures are recorded. */
export async function runAgent(opts: RunOptions): Promise<RunResult> {
  try {
    const started = await startRun(opts);
    if (!started.ok) return started;
    return await executeRun(started.runId, started.def, opts);
  } catch (e) {
    console.error(`[agents] ${opts.agent} could not start:`, (e as Error).message);
    return { ok: false, runId: null, reason: "error", message: "This helper is unavailable right now." };
  }
}

export async function executeRun(runId: string, def: AgentDef, opts: RunOptions): Promise<RunResult> {
  const t0 = Date.now();
  let result: Record<string, unknown> = {};
  let steps = 0;
  const maxSteps = Math.min(def.maxSteps, opts.maxSteps ?? def.maxSteps);

  const ctx: ToolContext = {
    runId,
    agent: def.key,
    userId: opts.userId ?? null,
    trigger: opts.trigger,
    saveResult: async (patch) => {
      result = { ...result, ...patch };
      await db.agentRun.update({ where: { id: runId }, data: { result: json(result) } });
    },
  };
  const finish = async (status: "SUCCEEDED" | "FAILED", output: string | null, error: string | null, flagged = false): Promise<RunResult> => {
    await db.agentRun.update({ where: { id: runId }, data: { status, output, error, flagged, durationMs: Date.now() - t0, finishedAt: new Date(), result: json(result) } });
    return { ok: true, runId, status, output, error, result };
  };

  const call: CallTool = async <T,>(name: string, input: unknown = {}) => {
    if (steps >= maxSteps) throw new ToolError(`Step limit (${maxSteps}) reached.`);
    const index = steps++;
    const t = Date.now();
    const log = (output: unknown, isError: boolean) => {
      const full = JSON.stringify(output ?? null);
      return db.agentStep.create({ data: { runId, index, toolName: name, input: json(input), output: full.length > 10_000 ? { cut: clip(full, 10_000) } : json(output), isError, durationMs: Date.now() - t } });
    };
    const tool = getTool(name);
    let problem: string | null = null;
    if (!tool || !def.tools.includes(name)) problem = `Tool ${name} is not available to this agent.`;
    else if (tool.permission === "PUBLISH") problem = "Agents may not publish. A person publishes from the admin.";
    const parsed = tool && !problem ? tool.input.safeParse(input) : null;
    if (parsed && !parsed.success) problem = `Invalid input for ${name}: ${parsed.error.issues.map((i) => `${i.path.join(".") || "input"} ${i.message}`).join("; ")}`;
    if (problem) {
      await log({ error: problem }, true);
      throw new ToolError(problem);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, rej) => (timer = setTimeout(() => rej(new Error("Tool timed out after 60 s")), 60_000)));
      const output = await Promise.race([tool!.run(parsed!.data, ctx), timeout]);
      await log(output, false);
      return output as T;
    } catch (e) {
      await log({ error: (e as Error).message }, true);
      throw new ToolError(`${name} failed: ${(e as Error).message}`);
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    toolsForAgent(def.key); // refuses agents that list PUBLISH or unknown tools
    const report = (await (opts.logic ?? def.run)(opts.input, call, ctx)).trim();
    const check = checkOutput(report);
    if (!check.ok) return finish("SUCCEEDED", `[Hidden by the safety filter: ${check.reasons.join(", ")}. See the steps.]`, null, true);
    return finish("SUCCEEDED", report || null, null);
  } catch (e) {
    const message = (e as Error).message ?? String(e);
    console.error(`[agents] run ${runId} (${def.key}) failed:`, message);
    return finish("FAILED", null, clip(message, 1000)).catch(() => ({ ok: false as const, runId, reason: "error" as const, message }));
  }
}
