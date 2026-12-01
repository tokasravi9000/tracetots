/**
 * Agent framework tests (rule-based agents, local database, no external services).
 *   npm test
 */
import "dotenv/config";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { db } from "@/lib/db";
import { cronMatches, isValidCron, previousRun } from "./cron";
import { checkOutput } from "./safety";
import { checkAgentTools, listAllTools, toolsForAgent } from "./registry";
import { AGENTS } from "./definitions";
import { runAgent, type RunOptions } from "./run";
import { getLibraryStats } from "./tools/library";
import { defineTool, type ToolContext } from "./types";

const AGENT = "self-check";
const ctx: ToolContext = { runId: "x", agent: AGENT, userId: null, trigger: "CLI", saveResult: async () => {} };
const run = (o: Partial<RunOptions>) => runAgent({ agent: AGENT, trigger: "CLI", ...o });
const steps = (runId: string) => db.agentStep.findMany({ where: { runId }, orderBy: { index: "asc" } });
const started = new Date();

let saved: { enabled: boolean; maxRunsPerDay: number } | null = null;
before(async () => {
  const s = await db.agentSetting.findUnique({ where: { agent: AGENT } });
  saved = s ? { enabled: s.enabled, maxRunsPerDay: s.maxRunsPerDay } : null;
  await db.agentSetting.upsert({ where: { agent: AGENT }, update: { enabled: true, maxRunsPerDay: 1000 }, create: { agent: AGENT, enabled: true, maxRunsPerDay: 1000 } });
});
after(async () => {
  await db.agentRun.deleteMany({ where: { agent: AGENT, trigger: "CLI", createdAt: { gte: started } } });
  if (saved) await db.agentSetting.update({ where: { agent: AGENT }, data: saved });
  else await db.agentSetting.delete({ where: { agent: AGENT } });
  await db.$disconnect();
});

describe("cron", () => {
  it("validates expressions", () => {
    assert.ok(isValidCron("0 4 * * *"));
    assert.ok(isValidCron("*/15 1-5 * * 1,3"));
    assert.ok(!isValidCron("every day"));
    assert.ok(!isValidCron("0 4 * *"));
  });
  it("matches and finds the previous run", () => {
    assert.ok(cronMatches("0 4 * * *", new Date("2026-11-18T04:00:00Z")));
    assert.ok(!cronMatches("0 4 * * *", new Date("2026-11-18T04:01:00Z")));
    assert.ok(cronMatches("0 3 * * 1", new Date("2026-11-16T03:00:00Z"))); // a Monday
    assert.equal(previousRun("0 4 * * *", new Date("2026-11-18T10:22:00Z"))?.toISOString(), "2026-11-18T04:00:00.000Z");
    assert.equal(previousRun("0 4 * * *", new Date("2026-11-18T03:59:00Z"))?.toISOString(), "2026-11-17T04:00:00.000Z");
  });
});

describe("safety filter", () => {
  it("flags unsuitable text and passes normal text", () => {
    assert.ok(checkOutput("Trace the apple and count 5 balloons for Diwali.").ok);
    assert.deepEqual(checkOutput("A scary zombie with a gun").reasons.sort(), ["scary content", "weapons"]);
  });
});

describe("registry", () => {
  it("never gives an agent a PUBLISH tool", () => {
    const publish = defineTool({ name: "publishSheet", description: "x", permission: "PUBLISH", input: z.object({}), run: async () => null });
    assert.throws(() => checkAgentTools({ key: "t", tools: ["publishSheet"] }, () => publish), /may not use PUBLISH/);
    assert.throws(() => checkAgentTools({ key: "t", tools: ["nope"] }, () => undefined), /unknown tool/);
    for (const a of AGENTS) assert.ok(toolsForAgent(a.key).every((t) => t.permission !== "PUBLISH"));
    assert.ok(listAllTools().every((t) => t.permission !== "PUBLISH" || t.agents.length === 0));
  });
});

describe("tools", () => {
  it("getLibraryStats counts sheets per section and age", async () => {
    const r = (await getLibraryStats.run({}, ctx)) as { sections: { published: number }[]; ageGroups: unknown[]; pendingReview: number };
    assert.equal(r.sections.length, await db.section.count());
    assert.ok(r.sections.every((s) => typeof s.published === "number"));
    assert.equal(r.ageGroups.length, 3);
    assert.equal(typeof r.pendingReview, "number");
  });
});

describe("runAgent", () => {
  it("runs the self-check agent and logs its tool call", async () => {
    const r = await run({});
    assert.ok(r.ok && r.status === "SUCCEEDED", JSON.stringify(r));
    assert.match(r.ok ? r.output ?? "" : "", /^\d+ published sheets; the thinnest section is /);
    const s = await steps(r.runId!);
    assert.deepEqual(s.map((x) => x.toolName), ["getLibraryStats"]);
    assert.ok(!s[0]!.isError);
  });
  it("fails the run on bad tool input or a tool the agent may not use", async () => {
    const bad = await run({ logic: async (_i, call) => (await call("getLibraryStats", "not an object"), "x") });
    assert.ok(bad.ok && bad.status === "FAILED" && /Invalid input/.test(bad.error!));
    const other = await run({ logic: async (_i, call) => (await call("deleteEverything"), "x") });
    assert.ok(other.ok && other.status === "FAILED" && /not available/.test(other.error!));
    assert.ok((await steps(other.runId!))[0]!.isError);
  });
  it("respects the kill switch", async () => {
    await db.agentSetting.update({ where: { agent: AGENT }, data: { enabled: false } });
    const r = await run({});
    assert.ok(!r.ok && r.reason === "disabled");
    const forced = await run({ ignoreDisabled: true });
    assert.ok(forced.ok);
    await db.agentSetting.update({ where: { agent: AGENT }, data: { enabled: true } });
  });
  it("stops at the daily run limit", async () => {
    await db.agentSetting.update({ where: { agent: AGENT }, data: { maxRunsPerDay: 0 } });
    const r = await run({});
    assert.ok(!r.ok && r.reason === "limit");
    await db.agentSetting.update({ where: { agent: AGENT }, data: { maxRunsPerDay: 1000 } });
  });
  it("stops at the step limit", async () => {
    const r = await run({ maxSteps: 2, logic: async (_i, call) => { for (;;) await call("getLibraryStats"); } });
    assert.ok(r.ok && r.status === "FAILED" && /Step limit \(2\)/.test(r.error!));
    assert.equal((await steps(r.runId!)).length, 2);
  });
  it("hides unsuitable output", async () => {
    const r = await run({ logic: async () => "Here is a horror story with blood." });
    assert.ok(r.ok && r.status === "SUCCEEDED" && /Hidden by the safety filter/.test(r.output!));
    assert.ok((await db.agentRun.findUniqueOrThrow({ where: { id: r.runId! } })).flagged);
  });
  it("never throws when the agent's code fails", async () => {
    const r = await run({ logic: async () => { throw new Error("boom"); } });
    assert.ok(r.ok && r.status === "FAILED" && r.error === "boom");
  });
  it("saves structured results", async () => {
    const r = await run({ logic: async (_i, _c, c) => (await c.saveResult({ drafts: 3 }), "made 3 drafts") });
    assert.ok(r.ok && r.result.drafts === 3);
  });
});
