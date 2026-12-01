"use client";

import { useRegion } from "@/components/region/use-region";

/** For visitors in India: the Hindi title ("चिड़िया कैसे बनाएं"). */
export function HindiTitle({ hi, className }: { hi: string; className?: string }) {
  return useRegion() === "in" ? (
    <span lang="hi" className={className}>
      {hi} कैसे बनाएं
    </span>
  ) : null;
}
