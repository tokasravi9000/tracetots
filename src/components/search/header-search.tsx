"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SearchBox } from "./search-box";

/** Magnifier button in the header: opens the search box in a panel under the header. */
export function HeaderSearch() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);

  // Close when the page changes (adjusting state during render, as React recommends).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="header-search"
        aria-label={open ? "Close search" : "Search worksheets"}
        onClick={() => setOpen((v) => !v)}
        className="hover:bg-paper flex size-11 shrink-0 items-center justify-center rounded-lg"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          {open ? (
            <path d="M6 6l12 12M18 6 6 18" />
          ) : (
            <>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </>
          )}
        </svg>
      </button>
      {open ? (
        <div
          id="header-search"
          className="border-edge bg-sheet absolute inset-x-0 top-16 z-40 border-b py-4 shadow-[0_6px_0_0_var(--color-edge)]"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SearchBox size="compact" autoFocus onClose={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
