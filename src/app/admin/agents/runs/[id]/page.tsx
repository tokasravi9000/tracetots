import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { agentDef } from "@/lib/agents/definitions";
import { LiveRefresh } from "@/components/agents/run-now";
import { RunStatus } from "@/components/agents/run-status";

export default function RunPage({ params }: PageProps<"/admin/agents/runs/[id]">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <Run params={params} />
    </Suspense>
  );
}

const pretty = (v: unknown) => JSON.stringify(v, null, 2);

async function Run({ params }: Pick<PageProps<"/admin/agents/runs/[id]">, "params">) {
  await requireAdmin();
  const run = await db.agentRun.findUnique({ where: { id: (await params).id }, include: { steps: { orderBy: { index: "asc" } }, user: { select: { email: true } } } });
  if (!run) notFound();
  const def = agentDef(run.agent);
  return (
    <>
      <LiveRefresh active={run.status === "RUNNING"} />
      <Link href={`/admin/agents?agent=${run.agent}#runs`} className="text-pencil hover:text-crayon">← {def?.name ?? run.agent} runs</Link>
      <h1 className="mt-1 flex flex-wrap items-center gap-3 text-[1.8rem]">Run <RunStatus status={run.status} flagged={run.flagged} /></h1>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-[0.95rem] sm:grid-cols-3 lg:grid-cols-4">
        <div><dt className="text-pencil">Started</dt><dd>{run.createdAt.toLocaleString("en-GB")}</dd></div>
        <div><dt className="text-pencil">Trigger</dt><dd>{run.trigger}{run.user ? ` by ${run.user.email}` : ""}</dd></div>
        <div><dt className="text-pencil">Input</dt><dd>{run.inputSummary}</dd></div>
        <div><dt className="text-pencil">Duration</dt><dd>{run.durationMs != null ? `${(run.durationMs / 1000).toFixed(1)} s` : "still running…"}</dd></div>
      </dl>
      {run.error ? <p className="mt-4 rounded-md bg-tint-puzzles p-3"><strong>Error:</strong> {run.error}</p> : null}
      {run.output ? (
        <section className="paper mt-4 p-4">
          <h2 className="text-[1.2rem]">Report</h2>
          <p className="mt-1 whitespace-pre-wrap">{run.output}</p>
        </section>
      ) : null}
      {run.result && Object.keys(run.result as object).length ? (
        <details className="paper mt-4 p-4" open>
          <summary className="cursor-pointer font-semibold">Saved result</summary>
          <pre className="mt-2 max-h-96 overflow-auto rounded bg-paper p-3 text-[0.85rem]">{pretty(run.result)}</pre>
        </details>
      ) : null}
      <h2 className="mt-8 text-[1.4rem]">Tool calls ({run.steps.length})</h2>
      <ol className="mt-3 flex flex-col gap-3">
        {run.steps.map((s) => (
          <li key={s.id} className={`rounded-md border-2 p-3 ${s.isError ? "border-danger/40" : "border-edge"}`}>
            <p className="font-semibold">
              {s.index + 1}. {s.toolName}
              <span className="ml-2 text-[0.9rem] font-normal text-pencil">
                {s.durationMs} ms{s.isError ? " · error" : ""}
              </span>
            </p>
            {s.input != null ? <details className="mt-1"><summary className="cursor-pointer text-[0.95rem] text-crayon">Input</summary><pre className="mt-1 max-h-72 overflow-auto rounded bg-paper p-2 text-[0.82rem]">{pretty(s.input)}</pre></details> : null}
            <details className="mt-1" open={s.isError}><summary className="cursor-pointer text-[0.95rem] text-crayon">Output</summary><pre className="mt-1 max-h-72 overflow-auto rounded bg-paper p-2 text-[0.82rem] whitespace-pre-wrap">{pretty(s.output)}</pre></details>
          </li>
        ))}
      </ol>
    </>
  );
}
