"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteWorksheetAction, setWorksheetStatusAction } from "@/lib/admin/actions";
import type { WorksheetStatus } from "@/generated/prisma/enums";

const btn = "min-h-10 rounded-lg border-2 px-3 text-[0.95rem] font-semibold disabled:opacity-50";

/** Publish / unpublish, edit, delete (with a second "are you sure" click). */
export function RowActions({ id, title, status }: { id: string; title: string; status: WorksheetStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.message);
      else router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {status === "PUBLISHED" ? (
        <button
          type="button"
          disabled={pending}
          className={`${btn} border-edge hover:border-ink/40`}
          onClick={() => run(() => setWorksheetStatusAction(id, "DRAFT"))}
        >
          Unpublish
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          className={`${btn} border-crayon bg-crayon hover:bg-crayon-dark text-white`}
          onClick={() => run(() => setWorksheetStatusAction(id, "PUBLISHED"))}
        >
          Publish
        </button>
      )}
      <Link
        href={`/admin/worksheets/${id}`}
        className={`${btn} border-edge hover:border-crayon hover:text-crayon inline-flex items-center`}
        aria-label={`Edit “${title}”`}
      >
        Edit
      </Link>
      {confirming ? (
        <>
          <button
            type="button"
            disabled={pending}
            className={`${btn} border-danger bg-danger text-white`}
            onClick={() => run(() => deleteWorksheetAction(id))}
          >
            Yes, delete
          </button>
          <button type="button" className={`${btn} border-edge`} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          className={`${btn} border-edge text-danger hover:border-danger`}
          onClick={() => setConfirming(true)}
          aria-label={`Delete “${title}”`}
        >
          Delete
        </button>
      )}
      {error ? (
        <p role="alert" className="text-danger w-full text-right text-[0.9rem]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
