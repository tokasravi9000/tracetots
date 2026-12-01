import type { AgentDef, ToolDef } from "./types";
import { AGENTS } from "./definitions";
import { getLibraryStats } from "./tools/library";
import { checkSkillSheets } from "./tools/skills";
import { queueNewSheets } from "./tools/generation";
import { checkDrawings, createDrawingTask, getDrawingCoverage } from "./tools/drawings";

/**
 * The tool registry. Every tool an agent can call is listed here once.
 * A PUBLISH tool can be registered (for completeness) but is never given to an agent.
 */
const TOOLS: ToolDef[] = [getLibraryStats, checkSkillSheets, checkDrawings, getDrawingCoverage, createDrawingTask, queueNewSheets];

const byName = new Map(TOOLS.map((t) => [t.name, t]));
export const getTool = (name: string) => byName.get(name);

/** Tools an agent may call. Throws if an agent definition lists a PUBLISH tool or an unknown one. */
export function toolsForAgent(agentKey: string): ToolDef[] {
  const def = AGENTS.find((a) => a.key === agentKey);
  if (!def) throw new Error(`Unknown agent ${agentKey}`);
  return checkAgentTools(def, getTool);
}

/** The PUBLISH guard, separate so it can be tested with any tool list. */
export function checkAgentTools(def: Pick<AgentDef, "key" | "tools">, lookup: (name: string) => ToolDef | undefined): ToolDef[] {
  const agentKey = def.key;
  return def.tools.map((name) => {
    const tool = lookup(name);
    if (!tool) throw new Error(`Agent ${agentKey} lists unknown tool ${name}`);
    if (tool.permission === "PUBLISH") throw new Error(`Agent ${agentKey} may not use PUBLISH tool ${name}`);
    return tool;
  });
}

export type ToolInfo = { name: string; description: string; permission: ToolDef["permission"]; agents: string[] };

/** For the docs page "Agent tools" (auto-generated). */
export function listAllTools(): ToolInfo[] {
  return TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    permission: t.permission,
    agents: AGENTS.filter((a) => a.tools.includes(t.name)).map((a) => a.name),
  }));
}
