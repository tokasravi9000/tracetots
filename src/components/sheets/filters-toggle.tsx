"use client";

import { useState, type ReactNode } from "react";

/** On phones, extra filters fold away behind a button; on large screens they are always shown. */
export function FiltersToggle({
  children,
  startOpen,
  activeCount,
}: {
  children: ReactNode;
  startOpen: boolean;
  activeCount: number;
}) {
  const [open, setOpen] = useState(startOpen);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="more-filters"
        onClick={() => setOpen((v) => !v)}
        className="border-edge bg-sheet flex min-h-11 items-center justify-between rounded-lg border-2 px-3 font-semibold sm:col-span-2 lg:hidden"
      >
        <span>More filters{activeCount ? ` (${activeCount})` : ""}</span>
        <span aria-hidden="true" className="text-crayon text-xl">
          {open ? "−" : "+"}
        </span>
      </button>
      <div
        id="more-filters"
        className={`${open ? "grid" : "hidden"} gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-1 lg:flex lg:gap-3 lg:*:min-w-0 lg:*:flex-1`}
      >
        {children}
      </div>
    </>
  );
}
