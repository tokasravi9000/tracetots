"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { publishAllAction, type BulkReviewResult } from "@/lib/admin/actions";
import type { WorksheetStatus } from "@/generated/prisma/enums";

const btn = "min-h-11 rounded-lg border-2 px-4 font-semibold disabled:opacity-50";

/**
 * "Publish all N": publishes every draft and sheet waiting for review that matches the current
 * filters (all pages), after a second "are you sure" click. Sheets that can't be published yet
 * (unreviewed Hindi lists or drawings) are skipped and listed with the reason.
 */
export function PublishAll({
  count,
  filters,
  scope,
}: {
  count: number;
  filters: { q?: string; status?: WorksheetStatus; job?: string };
  /** e.g. "matching “apple”"; empty for the whole library. */
  scope: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<BulkReviewResult>();
  const [pending, start] = useTransition();
  const n = count.toLocaleString("en-GB");

  const run = () =>
    start(async () => {
      const r = await publishAllAction(filters);
      setResult(r);
      setConfirming(false);
      if (r.ok) router.refresh();
    });

  return (
    <div className="flex flex-col gap-2">
      {count > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="font-semibold">
                Publish {n} unpublished sheet{count === 1 ? "" : "s"}
                {scope ? ` ${scope}` : ""}?
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={run}
                className={`${btn} border-crayon bg-crayon hover:bg-crayon-dark text-white`}
              >
                {pending ? "Publishing…" : "Yes, publish all"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirming(false)}
                className={`${btn} border-edge`}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setResult(undefined);
                setConfirming(true);
              }}
              className={`${btn} border-crayon bg-crayon hover:bg-crayon-dark text-white`}
            >
              Publish all {n}
            </button>
          )}
        </div>
      ) : null}
      {result ? (
        <div role="status" className={result.ok ? "" : "text-danger"}>
          <p className="font-semibold">{result.message}</p>
          {result.skipped?.length ? (
            <ul className="text-pencil mt-1 list-disc pl-5 text-[0.95rem]">
              {result.skipped.map((s) => (
                <li key={s.reason}>
                  {s.count} skipped: {s.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
