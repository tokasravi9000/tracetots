"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { REGIONS, REGION_CODES, type RegionCode } from "@/config/regions";
import { setRegionAction } from "@/lib/region/actions";
import { Flag } from "./flag";
import { useRegion, writeRegionCookie } from "./use-region";

/**
 * Small region dropdown (header and footer). Labels switch instantly from the cookie;
 * the server action saves the choice and re-renders this page with the new prices.
 */
export function RegionSwitcher({ placement = "header" }: { placement?: "header" | "footer" | "menu" }) {
  const current = useRegion();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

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

  const choose = (code: RegionCode) => {
    setOpen(false);
    button.current?.focus();
    if (code === current) return;
    writeRegionCookie(code);
    start(async () => {
      await setRegionAction(code);
    });
  };

  const r = current ? REGIONS[current] : null;
  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={r ? `Region: ${r.name}, prices in ${r.currency}. Change region` : "Change region"}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold hover:text-crayon ${placement === "header" ? "border-edge border-2" : "border-edge border-2 bg-sheet"} ${pending ? "opacity-70" : ""}`}
      >
        {r ? <Flag code={r.code} /> : <span className="h-4 w-6 rounded-[2px] bg-edge" aria-hidden="true" />}
        <span className={placement === "header" ? "hidden sm:inline lg:hidden xl:inline" : ""}>{r?.short ?? "Region"}</span>
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Choose your region"
          className={`border-edge bg-sheet absolute z-40 mt-1 w-64 rounded-lg border-2 p-1 shadow-[3px_3px_0_0_var(--color-edge)] ${placement === "header" ? "right-0 top-full" : placement === "menu" ? "left-0 top-full" : "bottom-full left-0 mb-1"}`}
        >
          {REGION_CODES.map((code) => {
            const x = REGIONS[code];
            return (
              <li key={code} role="option" aria-selected={code === current}>
                <button
                  type="button"
                  autoFocus={code === current}
                  onClick={() => choose(code)}
                  className="hover:bg-tint-tracing aria-[current=true]:bg-tint-tracing flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 text-left"
                  aria-current={code === current}
                >
                  <Flag code={code} />
                  <span className="flex-1">
                    <span className="block font-semibold">{x.name}</span>
                    <span className="text-pencil block text-[0.85rem]">
                      {x.currency} · {x.paper === "LETTER" ? "US Letter" : "A4"}
                    </span>
                  </span>
                  {code === current ? <span aria-hidden="true">✓</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
