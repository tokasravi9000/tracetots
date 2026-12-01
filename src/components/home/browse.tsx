import Image from "next/image";
import Link from "next/link";
import type { GradeInfo } from "@/lib/worksheets/queries";
import { TINT_BG } from "@/components/sheets/sheet-thumb";
import { GradeName } from "@/components/region/regional-text";

/** Three big age tiles: "3–4" written on handwriting lines. */
export function BrowseByAge({ grades, counts }: { grades: GradeInfo[]; counts: Record<string, number> }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {grades.map((g) => (
        <li key={g.slug}>
          <Link
            href={`/age/${g.slug}`}
            className="paper group hover:border-crayon flex h-full flex-col gap-1 p-5 transition-colors"
          >
            <span className="text-pencil">Age</span>
            <span className="ruled font-display text-ink group-hover:text-crayon self-start text-[2.6rem] leading-none font-bold">
              {g.minAge}–{g.maxAge}
            </span>
            <span className="mt-2 font-semibold">
              <GradeName slug={g.slug} fallback={g.localNames} />
            </span>
            <span className="text-pencil text-[0.95rem]">{counts[g.slug] ?? 0} sheets</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Category = { slug: string; name: string; description: string; tint: string };
type SectionInfo = { slug: string; name: string; categorySlug: string };
type Summary = Record<
  string,
  { count: number; cover: { id: string; previewWidth: number; previewHeight: number } | null }
>;

/** Activity tiles, each showing a real sheet from that activity. */
export function BrowseByActivity({
  categories,
  summary,
  sections,
  sectionCounts,
}: {
  categories: Category[];
  summary: Summary;
  sections: SectionInfo[];
  sectionCounts: Record<string, number>;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((c) => {
        const info = summary[c.slug];
        return (
          <li key={c.slug}>
            <Link
              href={`/worksheets/${c.slug}`}
              className={`group flex h-full flex-col overflow-hidden rounded-md ${TINT_BG[c.tint] ?? "bg-tint-tracing"}`}
            >
              <div className="relative h-40 overflow-hidden px-8 pt-5 sm:h-44">
                {info?.cover ? (
                  <Image
                    src={`/api/previews/${info.cover.id}`}
                    alt=""
                    width={info.cover.previewWidth}
                    height={info.cover.previewHeight}
                    sizes="(min-width: 640px) 30vw, 90vw"
                    className="border-edge w-full rotate-[-2deg] border bg-white shadow-[3px_3px_0_0_var(--color-edge)] transition-transform group-hover:rotate-0 motion-reduce:transition-none"
                  />
                ) : null}
              </div>
              <div className="border-edge bg-sheet flex flex-1 flex-col gap-1 border-t p-4">
                <span className="font-display group-hover:text-crayon text-[1.3rem] font-bold">{c.name}</span>
                <ul className="text-pencil flex flex-col text-[0.95rem]">
                  {sections
                    .filter((s) => s.categorySlug === c.slug)
                    .map((s) => (
                      <li key={s.slug} className="flex justify-between gap-2">
                        <span>{s.name}</span>
                        <span className="tabular-nums">{sectionCounts[s.slug] ?? 0}</span>
                      </li>
                    ))}
                </ul>
                <span className="text-crayon mt-auto pt-2 font-semibold">
                  See all {(info?.count ?? 0).toLocaleString("en-GB")} sheets
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
