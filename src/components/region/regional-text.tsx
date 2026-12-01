"use client";

import { gradeName, gradeNamesForAges, spell } from "@/lib/region";
import { useRegion } from "./use-region";

/**
 * Small client leaves for region-specific words inside cached server pages.
 * Before hydration they show the British/neutral text, then the visitor's version.
 */

/** "Colouring" → "Coloring" for USA. */
export function Sp({ children }: { children: string }) {
  return <>{spell(children, useRegion())}</>;
}

/** Local school name for an age group slug ("3-4" → "Reception"/"Pre-K"/…). */
export function GradeName({ slug, fallback = "" }: { slug: string; fallback?: string }) {
  const code = useRegion();
  return <>{(code && gradeName(slug, code)) || fallback}</>;
}

/** "Age 3–4" → "Age 3–4 · Nursery" (names for the visitor's region). */
export function AgeLabel({ label }: { label: string }) {
  const code = useRegion();
  const m = /(\d+)\s*[–-]\s*(\d+)/.exec(label);
  const names = code && m ? gradeNamesForAges(Number(m[1]), Number(m[2]), code) : "";
  return <>{names ? `${label} · ${names}` : label}</>;
}

/** <option>s for an age filter: "Age 3–4 (Nursery)". */
export function GradeOptions({ grades }: { grades: { slug: string; name: string; fallback: string }[] }) {
  const code = useRegion();
  return grades.map((g) => (
    <option key={g.slug} value={g.slug}>
      {`${g.name} (${(code && gradeName(g.slug, code)) || g.fallback})`}
    </option>
  ));
}
