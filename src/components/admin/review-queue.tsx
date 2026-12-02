"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { bulkReviewAction, type BulkReviewResult } from "@/lib/admin/actions";
import { ReviewActions } from "./review-actions";

export type QueueItem = { id: string; title: string; description: string; meta: string; previewWidth: number; previewHeight: number };
type Props = {
  items: QueueItem[];
  /** Waiting in the current filter */
  total: number;
  page: number;
  pageCount: number;
  section?: string;
  sectionName?: string;
};

const btn = "min-h-11 rounded-lg px-4 font-display font-semibold disabled:opacity-50";

/**
 * Review queue with selection: tick sheets (shift-click selects a range), "select all on this page",
 * or "select all N waiting", then approve or reject them in one go.
 */
export function ReviewQueue({ items, total, page, pageCount, section, sectionName }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [everything, setEverything] = useState(false); // all `total`, not just this page
  const [result, setResult] = useState<BulkReviewResult>();
  const [pending, start] = useTransition();
  const last = useRef<number | null>(null);
  const pageBox = useRef<HTMLInputElement>(null);

  const allOnPage = items.length > 0 && items.every((i) => selected.has(i.id));
  const someOnPage = items.some((i) => selected.has(i.id));
  const count = everything ? total : selected.size;
  const scope = sectionName ? `in ${sectionName}` : "waiting";

  // New page or filter: start with nothing selected.
  const key = `${page}|${section ?? ""}|${items[0]?.id ?? ""}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setSelected(new Set());
    setEverything(false);
  }
  useEffect(() => {
    if (pageBox.current) pageBox.current.indeterminate = someOnPage && !allOnPage;
  }, [someOnPage, allOnPage]);

  const toggle = (i: number, shift: boolean) => {
    setEverything(false);
    const anchor = last.current; // read now: the state updater below runs later
    setSelected((cur) => {
      const next = new Set(cur);
      const on = !cur.has(items[i]!.id);
      const [a, b] = shift && anchor !== null ? [Math.min(anchor, i), Math.max(anchor, i)] : [i, i];
      for (let k = a; k <= b; k++) {
        if (on) next.add(items[k]!.id);
        else next.delete(items[k]!.id);
      }
      return next;
    });
    last.current = i;
  };
  const togglePage = () => {
    setEverything(false);
    setSelected(allOnPage ? new Set() : new Set(items.map((i) => i.id)));
  };
  const run = (status: "PUBLISHED" | "REJECTED") => {
    const verb = status === "PUBLISHED" ? "Approve and publish" : "Reject";
    if ((everything || count > 1) && !window.confirm(`${verb} ${count} sheet${count === 1 ? "" : "s"}${everything ? ` (${scope})` : ""}?`)) return;
    start(async () => {
      const r = await bulkReviewAction(everything ? { status, all: { section } } : { status, ids: [...selected] });
      setResult(r);
      if (r.ok) {
        setSelected(new Set());
        setEverything(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="border-edge bg-paper/95 sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-3 rounded-lg border-2 px-3 py-2 backdrop-blur">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <input ref={pageBox} type="checkbox" checked={allOnPage} onChange={togglePage} className="accent-crayon size-5" />
          Select all on this page ({items.length})
        </label>
        {allOnPage && total > items.length && !everything ? (
          <button type="button" onClick={() => setEverything(true)} className="text-crayon font-semibold underline">
            Select all {total} {scope}
          </button>
        ) : null}
        {everything ? (
          <span className="font-semibold">
            All {total} {scope} selected ·{" "}
            <button type="button" onClick={() => { setEverything(false); setSelected(new Set()); }} className="text-crayon underline">
              Clear
            </button>
          </span>
        ) : (
          <span className="text-pencil" aria-live="polite">{count ? `${count} selected` : "Tick sheets, or shift-click to select a range."}</span>
        )}
        <span className="ml-auto flex flex-wrap gap-2">
          <button type="button" disabled={!count || pending} onClick={() => run("PUBLISHED")} className={`${btn} bg-success hover:bg-success/90 text-white`}>
            {pending ? "Working…" : `Approve${count ? ` ${count}` : " selected"}`}
          </button>
          <button type="button" disabled={!count || pending} onClick={() => run("REJECTED")} className={`${btn} border-danger text-danger border-2 bg-white hover:bg-[#fdecea]`}>
            Reject{count ? ` ${count}` : " selected"}
          </button>
        </span>
      </div>

      {result?.message ? (
        <div role="status" className={`rounded-lg border-2 p-3 ${!result.ok ? "border-danger bg-[#fdecea]" : result.done ? "border-success bg-[#e8f5ee]" : "border-[#b7791f] bg-[#fff7e6]"}`}>
          <p className="font-semibold">{result.message}</p>
          {result.skipped?.length ? (
            <ul className="mt-1 list-disc pl-5 text-[0.95rem]">
              {result.skipped.map((s) => (
                <li key={s.reason}>
                  {s.count} × {s.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <ul className="grid gap-6 md:grid-cols-2">
        {items.map((w, i) => {
          const on = everything || selected.has(w.id);
          return (
            <li key={w.id} className={`paper relative flex flex-col gap-4 p-4 sm:p-5 ${on ? "ring-crayon ring-4" : ""}`}>
              <label className="border-edge absolute top-3 left-3 z-10 flex size-11 cursor-pointer items-center justify-center rounded-lg border-2 bg-white shadow-sm">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => {}}
                  onClick={(e) => {
                    if (everything) {
                      // Leaving "all N" mode: keep this page selected minus the one clicked.
                      setEverything(false);
                      setSelected(new Set(items.filter((x) => x.id !== w.id).map((x) => x.id)));
                      last.current = i;
                      return;
                    }
                    toggle(i, e.shiftKey);
                  }}
                  className="accent-crayon size-5"
                  aria-label={`Select “${w.title}”`}
                />
              </label>
              <Link href={`/admin/worksheets/${w.id}/view`} tabIndex={-1} aria-hidden="true">
                <Image
                  src={`/api/previews/${w.id}`}
                  alt=""
                  width={w.previewWidth}
                  height={w.previewHeight}
                  sizes="(min-width: 768px) 45vw, 90vw"
                  className="border-edge hover:border-crayon h-auto w-full border bg-white"
                  unoptimized
                />
              </Link>
              <div>
                <h2 className="text-[1.3rem]">
                  <Link href={`/admin/worksheets/${w.id}/view`} className="hover:text-crayon hover:underline">
                    {w.title}
                  </Link>
                </h2>
                <p className="text-pencil text-[0.95rem]">{w.meta}</p>
                <p className="mt-2">{w.description}</p>
              </div>
              <ReviewActions id={w.id} title={w.title} />
            </li>
          );
        })}
      </ul>

      {pageCount > 1 ? (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 ? (
            <Link href={href(page - 1, section)} className={`${btn} border-edge hover:border-crayon inline-flex items-center border-2`} rel="prev">
              Previous
            </Link>
          ) : null}
          <span className="text-pencil">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? (
            <Link href={href(page + 1, section)} className={`${btn} border-edge hover:border-crayon inline-flex items-center border-2`} rel="next">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

const href = (page: number, section?: string) => {
  const q = new URLSearchParams();
  if (section) q.set("section", section);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return `/admin/review${s ? `?${s}` : ""}`;
};
