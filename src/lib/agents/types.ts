import type { z } from "zod";

/**
 * READ: looks at data. CREATE_DRAFT: makes something a person must approve.
 * PUBLISH: makes something public. Agents can NEVER use PUBLISH tools.
 */
export type Permission = "READ" | "CREATE_DRAFT" | "PUBLISH";
export type Trigger = "CRON" | "MANUAL" | "USER" | "EVENT" | "CLI";

export type ToolContext = {
  runId: string;
  agent: string;
  userId: string | null;
  trigger: Trigger;
  /** Merges values into AgentRun.result (plan summaries, ids of created drafts…). */
  saveResult: (patch: Record<string, unknown>) => Promise<void>;
};

export type ToolDef<S extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  permission: Permission;
  input: S;
  run: (input: z.infer<S>, ctx: ToolContext) => Promise<unknown>;
};

export const defineTool = <S extends z.ZodType>(t: ToolDef<S>) => t as unknown as ToolDef;

/** Calls a tool through the registry (permission + input checks, step log). Throws if the tool fails. */
export type CallTool = <T = unknown>(name: string, input?: unknown) => Promise<T>;

/**
 * An agent is plain TypeScript (no AI model, no API cost). It decides what to do
 * with rules and calls tools only through `call`, so every action is checked and logged.
 */
export type AgentDef = {
  key: string;
  name: string;
  description: string;
  /** Plain-language summary of the rules, shown in /admin/agents and the docs. */
  rules: string;
  /** Short, name-free description of the input for the run log. */
  summarize: (input: unknown) => string;
  tools: string[];
  /** Maximum tool calls in one run. */
  maxSteps: number;
  defaultSchedule: string | null;
  defaultMaxRunsPerDay: number;
  /** Runs per user per day, by plan (user-facing agents only). */
  userDailyLimit?: { FREE: number; PREMIUM: number; SCHOOL: number };
  docsSlug: string;
  /** The agent's logic. Returns a short report for the run log. */
  run: (input: unknown, call: CallTool, ctx: ToolContext) => Promise<string>;
};
