import Link from "next/link";
import { agentDef } from "@/lib/agents/definitions";
import { agentStatus } from "@/lib/agents/settings";
import { RunStatus } from "@/components/agents/run-status";

/** LIVE box at the top of an agent's docs page. */
export async function AgentLiveBox({ agent }: { agent: string }) {
  if (!agentDef(agent)) {
    return <p className="rounded-md border-2 border-dashed border-edge p-3 text-pencil"><strong>LIVE:</strong> this agent is not built yet.</p>;
  }
  const { setting, runsToday, runsMonth, last } = await agentStatus(agent);
  return (
    <div className="rounded-md border-2 border-crayon/30 bg-tint-tracing p-4">
      <p className="font-display font-semibold">LIVE</p>
      <dl className="mt-1 grid gap-x-6 gap-y-1 text-[0.95rem] sm:grid-cols-3">
        <div><dt className="text-pencil">Status</dt><dd className="font-semibold">{setting.enabled ? "Enabled" : "Disabled"}</dd></div>
        <div><dt className="text-pencil">Schedule (UTC)</dt><dd className="font-mono text-[0.85rem]">{setting.schedule ?? "none"}</dd></div>
        <div><dt className="text-pencil">Runs today</dt><dd>{runsToday} of {setting.maxRunsPerDay}</dd></div>
        <div><dt className="text-pencil">Last run</dt><dd>{last ? <><RunStatus status={last.status} /> {last.createdAt.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</> : "never"}</dd></div>
        <div><dt className="text-pencil">Runs this month</dt><dd>{runsMonth} (no cost: rule-based)</dd></div>
        <div><dt className="text-pencil">History</dt><dd><Link href={`/admin/agents?agent=${agent}#runs`} className="text-crayon underline">Run history in /admin/agents</Link></dd></div>
      </dl>
    </div>
  );
}
