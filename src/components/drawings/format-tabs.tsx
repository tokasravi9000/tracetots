"use client";

import { useId, useState, type ReactNode } from "react";

/** Tabs for the sheet formats of one drawing (keyboard: arrow keys move between tabs). */
export function FormatTabs({ tabs }: { tabs: { key: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  return (
    <div>
      <div role="tablist" aria-label="Sheet formats" className="flex flex-wrap gap-2">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            id={`${id}-t${i}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls={`${id}-p${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const next = (active + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
              setActive(next);
              document.getElementById(`${id}-t${next}`)?.focus();
            }}
            className="border-edge aria-selected:border-crayon aria-selected:bg-tint-tracing aria-selected:text-crayon min-h-11 rounded-lg border-2 px-4 font-semibold"
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.key} id={`${id}-p${i}`} role="tabpanel" aria-labelledby={`${id}-t${i}`} hidden={i !== active} className="mt-4">
          {t.panel}
        </div>
      ))}
    </div>
  );
}
