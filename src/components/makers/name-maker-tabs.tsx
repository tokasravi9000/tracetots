"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { NameMaker } from "./name-maker";
import { HindiNameMaker } from "./hindi-name-maker";
import { useRegion } from "@/components/region/use-region";
import { showsHindi } from "@/lib/region";

/** English / हिंदी switch for the name maker. "?script=hi" opens the Hindi one. Render inside <Suspense>. */
export function NameMakerTabs({ fontFamily }: { fontFamily: string }) {
  const initial = useSearchParams().get("script") === "hi" ? "hi" : "latin";
  const [script, setScript] = useState<"latin" | "hi">(initial);
  // The Hindi maker is offered to visitors in India (a direct ?script=hi link still works).
  const hindi = showsHindi(useRegion()) || initial === "hi";
  const tab = (value: "latin" | "hi", label: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={script === value}
      onClick={() => {
        setScript(value);
        history.replaceState(null, "", value === "hi" ? "?script=hi" : window.location.pathname);
      }}
      className="font-display aria-selected:border-crayon aria-selected:text-crayon min-h-11 border-b-4 border-transparent px-4 text-[1.1rem] font-semibold"
    >
      {label}
    </button>
  );
  if (!hindi) return <NameMaker fontFamily={fontFamily} />;
  return (
    <>
      <div role="tablist" aria-label="Writing system" className="border-edge mb-6 flex gap-2 border-b-2">
        {tab("latin", "English letters")}
        {tab("hi", <span lang="hi">हिंदी (Hindi)</span>)}
      </div>
      {script === "hi" ? <HindiNameMaker /> : <NameMaker fontFamily={fontFamily} />}
    </>
  );
}
