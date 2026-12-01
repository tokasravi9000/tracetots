"use client";

import { useState, type ReactNode } from "react";

/** Monthly / yearly switch that shows one of two server-rendered price blocks. */
export function IntervalToggle({ monthly, yearly, saving }: { monthly: ReactNode; yearly: ReactNode; saving: string }) {
  const [yearlyOn, setYearly] = useState(true);
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Billing period" className="inline-flex self-start rounded-lg border-2 border-edge bg-sheet p-1">
        <button type="button" aria-pressed={!yearlyOn} onClick={() => setYearly(false)} className="rounded-md px-4 py-1.5 font-semibold text-pencil aria-pressed:bg-crayon aria-pressed:text-white">
          Monthly
        </button>
        <button type="button" aria-pressed={yearlyOn} onClick={() => setYearly(true)} className="rounded-md px-4 py-1.5 font-semibold text-pencil aria-pressed:bg-crayon aria-pressed:text-white">
          Yearly <span className="ml-1 rounded-full bg-highlight px-2 text-[0.8rem] text-ink">{saving}</span>
        </button>
      </div>
      {yearlyOn ? yearly : monthly}
    </div>
  );
}
