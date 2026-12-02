"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A header button that opens a panel of links. Closes on outside click, Escape,
 * clicking a link, and route change. Keeps the desktop bar short.
 */
export function NavDropdown({
  label,
  active = false,
  align = "left",
  panelClass = "w-64",
  buttonClass = "",
  pathname = "",
  children,
}: {
  label: ReactNode;
  /** Current path, passed in (not read here) so the static header can prerender. Closes the menu on change. */
  pathname?: string;
  /** Underline the button when the current page is inside this menu. */
  active?: boolean;
  align?: "left" | "right";
  panelClass?: string;
  buttonClass?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className={`text-ink hover:text-crayon flex min-h-11 items-center gap-1 rounded-md px-1.5 text-[0.9rem] font-semibold whitespace-nowrap xl:px-2.5 ${active ? "text-crayon" : ""} ${buttonClass}`}
      >
        <span className={active ? "underline decoration-2 underline-offset-8" : ""}>{label}</span>
        <svg viewBox="0 0 12 12" className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <div
        id={id}
        hidden={!open}
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        className={`border-edge bg-sheet absolute top-full z-40 mt-1 rounded-lg border-2 p-2 shadow-[3px_3px_0_0_var(--color-edge)] ${align === "right" ? "right-0" : "left-0"} ${panelClass}`}
      >
        {children}
      </div>
    </div>
  );
}

export const dropdownLink =
  "hover:bg-tint-tracing aria-[current=page]:text-crayon flex min-h-10 flex-col justify-center rounded-md px-2 py-1 font-semibold";
