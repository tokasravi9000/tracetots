"use client";

import { useState } from "react";
import type { PublicDrawing } from "@/lib/drawings/queries";

/**
 * "Show me the steps": plays the drawing one step at a time. The new parts draw in;
 * earlier steps stay light grey. Next / Back so a grown-up can go at the child's pace.
 * With reduced motion the steps simply appear (see .draw-in in globals.css).
 */
export function StepPlayer({ d, title }: { d: Pick<PublicDrawing, "viewBox" | "steps" | "instructions">; title: string }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const n = d.steps.length;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="bg-crayon min-h-12 rounded-lg px-5 text-[1.1rem] font-semibold text-white">
        ▶ Show me the steps
      </button>
    );
  return (
    <section aria-label={`Steps for ${title}`} className="paper flex flex-col items-center gap-3 p-4 sm:p-6">
      <p className="font-display text-[1.3rem] font-bold">
        Step {step} of {n}
      </p>
      <svg key={step} viewBox={d.viewBox.join(" ")} className="aspect-square w-full max-w-md" role="img" aria-label={`${title}, step ${step}`}>
        {d.steps.slice(0, step).map((parts, i) =>
          parts.map((p, j) => {
            const isNew = i === step - 1;
            if (p.dot) return <path key={`${i}-${j}`} d={p.d} fill={isNew ? "#1D2939" : "#B8C0CC"} className={isNew ? "dot-in" : undefined} />;
            return (
              <path
                key={`${i}-${j}`}
                d={p.d}
                fill="none"
                stroke={isNew ? "#1D2939" : "#B8C0CC"}
                strokeWidth={isNew ? 7 : 5}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                className={isNew ? "draw-in" : undefined}
                style={isNew ? { animationDelay: `${j * 0.5}s` } : undefined}
              />
            );
          }),
        )}
      </svg>
      <p aria-live="polite" className="max-w-md text-center text-[1.25rem]">
        {d.instructions[step - 1]}
      </p>
      <div className="flex gap-3">
        <button type="button" disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="border-edge min-h-12 rounded-lg border-2 px-5 font-semibold disabled:opacity-40">
          ← Back
        </button>
        {step < n ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} className="bg-crayon min-h-12 rounded-lg px-6 font-semibold text-white">
            Next →
          </button>
        ) : (
          <button type="button" onClick={() => setStep(1)} className="bg-crayon min-h-12 rounded-lg px-6 font-semibold text-white">
            Start again
          </button>
        )}
      </div>
      <button type="button" onClick={() => setOpen(false)} className="text-pencil underline">
        Close
      </button>
    </section>
  );
}
