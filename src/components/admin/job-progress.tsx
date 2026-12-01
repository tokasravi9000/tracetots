"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { JobSummary } from "@/lib/generation/runner";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Live progress for a generation job. While this is open it asks the server to
 * run the next batch (so jobs finish locally without cron); if a batch is already
 * running elsewhere it just polls.
 */
export function JobProgress({ initial }: { initial: JobSummary }) {
  const router = useRouter();
  const [job, setJob] = useState(initial);
  const [error, setError] = useState<string>();
  const running = job.status === "QUEUED" || job.status === "RUNNING";
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (!running) return;
    (async () => {
      while (alive.current) {
        try {
          const res = await fetch(`/api/admin/generation/${job.id}`, { method: "POST" });
          if (!res.ok) throw new Error(`Server said ${res.status}`);
          const next = (await res.json()) as JobSummary & { busy?: boolean };
          if (!alive.current) return;
          setJob(next);
          setError(undefined);
          if (next.status === "DONE" || next.status === "FAILED") {
            router.refresh();
            return;
          }
          if (next.busy) await wait(1500);
        } catch (e) {
          setError(`${(e as Error).message}. Retrying…`);
          await wait(3000);
        }
      }
    })();
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id]);

  const pct = job.total ? Math.round((job.progress / job.total) * 100) : 100;
  return (
    <div className="paper flex flex-col gap-3 p-5" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-[1.2rem] font-semibold">
          {running ? "Generating sheets…" : job.status === "DONE" ? "Finished" : "Stopped"}
        </p>
        <p className="text-pencil tabular-nums">
          {job.progress} of {job.total} · {pct}%
        </p>
      </div>
      <div
        className="bg-paper h-4 overflow-hidden rounded-full"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Generation progress"
      >
        <div
          className="bg-crayon h-full rounded-full transition-[width] motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
        <div className="flex gap-1.5">
          <dt className="text-pencil">Created</dt>
          <dd className="text-success font-semibold">{job.created}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-pencil">Skipped duplicates</dt>
          <dd className="font-semibold">{job.skipped}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-pencil">Failed</dt>
          <dd className={`font-semibold ${job.failed ? "text-danger" : ""}`}>{job.failed}</dd>
        </div>
      </dl>
      {running ? (
        <p className="text-pencil text-[0.95rem]">
          Keep this page open to finish faster. If you close it, the cron job carries on every minute.
        </p>
      ) : null}
      {error ? <p className="text-danger text-[0.95rem]">{error}</p> : null}
      {job.log.some((l) => l.startsWith("✗")) ? (
        <details>
          <summary className="text-crayon cursor-pointer font-semibold">Show problems</summary>
          <ul className="text-pencil mt-2 flex flex-col gap-1 text-[0.9rem]">
            {job.log
              .filter((l) => l.startsWith("✗"))
              .map((l, i) => (
                <li key={i}>{l}</li>
              ))}
          </ul>
        </details>
      ) : null}
      {!running ? (
        <div className="flex flex-wrap gap-4">
          <Link href={`/admin/worksheets?job=${job.id}`} className="text-crayon font-semibold underline">
            View the new sheets
          </Link>
          {!job.publish ? (
            <Link href="/admin/review" className="text-crayon font-semibold underline">
              Open the review queue
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
