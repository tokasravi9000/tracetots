"use client";

import { useTransition } from "react";
import { REGIONS, type RegionCode } from "@/config/regions";
import { setRegionAction } from "@/lib/region/actions";
import { useRegion, writeRegionCookie } from "./use-region";

/** On a region landing page: offer to switch when the visitor uses another region. */
export function UseRegionButton({ code }: { code: RegionCode }) {
  const current = useRegion();
  const [pending, start] = useTransition();
  if (!current) return null;
  if (current === code) return <span className="text-pencil font-semibold">✓ You’re using {REGIONS[code].short} settings</span>;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        writeRegionCookie(code);
        start(async () => {
          await setRegionAction(code);
        });
      }}
      className="bg-crayon min-h-11 rounded-lg px-4 font-semibold text-white disabled:opacity-60"
    >
      Use {REGIONS[code].short} prices and paper
    </button>
  );
}
