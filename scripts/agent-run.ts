/**
 * Runs one agent from the terminal.
 *
 *   npm run agent:run -- --agent=self-check
 *   npm run agent:run -- --agent=content --input='{"limit":5}'
 *   npm run agent:run -- --agent=content --force      # run even if switched off (daily limit still applies)
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { AGENTS } from "@/lib/agents/definitions";
import { runAgent } from "@/lib/agents/run";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=");

async function main() {
  const agent = arg("agent");
  if (!agent) {
    console.log(`Usage: npm run agent:run -- --agent=<${AGENTS.map((a) => a.key).join("|")}> [--input='{}'] [--force]`);
    process.exit(1);
  }
  const input = arg("input") ? JSON.parse(arg("input")!) : undefined;
  console.log(`Running ${agent}…`);
  const r = await runAgent({ agent, input, trigger: "CLI", ignoreDisabled: process.argv.includes("--force") });
  if (!r.ok) {
    console.log(`Not run: ${r.message}${r.reason === "disabled" ? " (add --force to run it anyway)" : ""}`);
    process.exitCode = 1;
    return;
  }
  const run = await db.agentRun.findUniqueOrThrow({ where: { id: r.runId }, include: { steps: { orderBy: { index: "asc" } } } });
  for (const s of run.steps) console.log(`  ${s.index + 1}. ${s.toolName}${s.isError ? " (error)" : ""} ${s.durationMs} ms`);
  console.log(`\n${r.status}${r.error ? `: ${r.error}` : ""}\n${r.output ?? ""}`);
  console.log(`\n${run.durationMs} ms · run ${run.id}`);
  if (r.status === "FAILED") process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
