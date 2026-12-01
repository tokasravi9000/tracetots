import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { allAgentStatus } from "@/lib/agents/settings";
import { saveAgentSettingAction } from "@/lib/agents/actions";
import { AGENTS } from "@/lib/agents/definitions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { RunNowButton } from "@/components/agents/run-now";
import { RunStatus } from "@/components/agents/run-status";

export const metadata: Metadata = { title: "Agents" };

export default function AgentsPage({ searchParams }: PageProps<"/admin/agents">) {
  return (
    <>
      <h1 className="text-[2rem]">AI agents</h1>
      <p className="mt-1 text-pencil">
        Agents are small rule-based programs (no AI service, no cost). They only read data and make drafts; a person approves anything that goes public. Switching an agent off stops all its runs at once. How they work:{" "}
        <Link href="/admin/docs/agents-overview" className="text-crayon underline">Agents overview</Link>.
      </p>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <Agents searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Agents({ searchParams }: Pick<PageProps<"/admin/agents">, "searchParams">) {
  await requireAdmin();
  const filter = String((await searchParams).agent ?? "");
  const [agents, runs] = await Promise.all([
    allAgentStatus(),
    db.agentRun.findMany({ where: filter ? { agent: filter } : {}, orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  return (
    <>
      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
        {agents.map(({ def, setting, runsToday, runsMonth, last }) => (
          <li key={def.key} className="paper flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[1.3rem]">{def.name}</h2>
                <p className="text-[0.95rem] text-pencil">{def.description}</p>
                <p className="mt-1 text-[0.9rem]"><span className="font-semibold">Rules:</span> {def.rules}</p>
              </div>
              <span className={`rounded-full px-3 py-0.5 text-[0.9rem] font-semibold ${setting.enabled ? "bg-tint-counting text-success" : "bg-paper text-pencil"}`}>{setting.enabled ? "On" : "Off"}</span>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.95rem] sm:grid-cols-3">
              <div><dt className="text-pencil">Runs today</dt><dd>{runsToday} of {setting.maxRunsPerDay}</dd></div>
              <div><dt className="text-pencil">Runs this month</dt><dd>{runsMonth}</dd></div>
              <div><dt className="text-pencil">Last run</dt><dd>{last ? <Link href={`/admin/agents/runs/${last.id}`} className="underline"><RunStatus status={last.status} /></Link> : "Never"}</dd></div>
              <div><dt className="text-pencil">Tools</dt><dd>{def.tools.length}</dd></div>
            </dl>
            <ActionForm action={saveAgentSettingAction} submitLabel="Save settings" booleans={["enabled"]} hidden={{ agent: def.key }} className="grid gap-3 sm:grid-cols-2">
              <Field label="Schedule (cron, UTC; empty = none)"><input name="schedule" defaultValue={setting.schedule ?? ""} placeholder="0 4 * * *" className={`${field} font-mono`} /></Field>
              <Field label="Max runs per day"><input name="maxRunsPerDay" type="number" step="1" min={0} max={1000} defaultValue={setting.maxRunsPerDay} className={field} /></Field>
              <label className="flex items-center gap-3 sm:col-span-2"><input type="checkbox" name="enabled" defaultChecked={setting.enabled} className="size-5 accent-crayon" /> Agent is on</label>
            </ActionForm>
            <div className="flex flex-wrap items-center gap-4 border-t border-dashed border-edge pt-3">
              <RunNowButton agent={def.key} />
              <Link href={`/admin/agents?agent=${def.key}#runs`} className="font-semibold text-crayon underline">Run history</Link>
              <Link href={`/admin/docs/${def.docsSlug}`} className="font-semibold text-crayon underline">Docs</Link>
            </div>
          </li>
        ))}
      </ul>

      <section id="runs" aria-labelledby="runs-h" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="runs-h" className="text-[1.5rem]">Run history{filter ? `: ${AGENTS.find((a) => a.key === filter)?.name ?? filter}` : ""}</h2>
          {filter ? <Link href="/admin/agents#runs" className="text-crayon underline">Show all agents</Link> : null}
        </div>
        {runs.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="text-pencil"><tr><th className="py-2 pr-3">When</th><th className="pr-3">Agent</th><th className="pr-3">Trigger</th><th className="pr-3">Status</th><th className="pr-3">Input</th><th className="pr-3">Report</th><th>Time</th></tr></thead>
              <tbody className="divide-y divide-dashed divide-edge">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3"><Link href={`/admin/agents/runs/${r.id}`} className="text-crayon underline">{r.createdAt.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</Link></td>
                    <td className="pr-3">{AGENTS.find((a) => a.key === r.agent)?.name ?? r.agent}</td>
                    <td className="pr-3">{r.trigger}</td>
                    <td className="pr-3"><RunStatus status={r.status} flagged={r.flagged} /></td>
                    <td className="max-w-56 truncate pr-3">{r.inputSummary}</td>
                    <td className="max-w-72 truncate pr-3">{r.output ?? r.error ?? ""}</td>
                    <td>{r.durationMs != null ? `${(r.durationMs / 1000).toFixed(1)} s` : "…"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-pencil">No runs yet.</p>
        )}
      </section>
    </>
  );
}
