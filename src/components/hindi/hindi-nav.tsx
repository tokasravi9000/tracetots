import Link from "next/link";
import { HINDI_GRADES, HINDI_PAGES, type HindiGradeSlug } from "@/config/hindi-seo";

/** Cards for every Hindi sheet type, optionally for one class (links to /hindi/<type>[/<class>]). */
export function HindiTypeCards({ counts, grade }: { counts: Record<string, number>; grade?: HindiGradeSlug }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {Object.entries(HINDI_PAGES).map(([slug, p]) => {
        const n = counts[p.section] ?? 0;
        return (
          <li key={slug}>
            <Link href={`/hindi/${slug}${grade ? `/${grade}` : ""}`} className="paper hover:border-crayon flex h-full flex-col gap-1 p-4 transition-colors">
              <span lang="hi" className="font-display text-[1.5rem] leading-tight font-semibold">
                {p.native}
              </span>
              <span className="font-semibold">{p.name}</span>
              <span className="text-pencil text-[0.9rem]">{n ? `${n} sheets` : "Coming soon"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function HindiGradeLinks({ base = "/hindi", current }: { base?: string; current?: HindiGradeSlug }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {(Object.keys(HINDI_GRADES) as HindiGradeSlug[]).map((g) => (
        <li key={g}>
          <Link
            href={`${base}/${g}`}
            aria-current={g === current ? "page" : undefined}
            className="bg-sheet border-edge hover:border-crayon aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing inline-flex min-h-11 items-center rounded-lg border-2 px-4 font-semibold"
          >
            {HINDI_GRADES[g].name} <span className="text-pencil ml-1 font-normal">(age {HINDI_GRADES[g].ages})</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
