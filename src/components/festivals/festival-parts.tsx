import Link from "next/link";
import type { Festival } from "@/config/festivals";
import type { FestivalSummary } from "@/lib/festivals/queries";
import { SheetGrid } from "@/components/sheets/sheet-thumb";
import { ButtonLink } from "@/components/ui/button";
import { Sp } from "@/components/region/regional-text";

export const festivalPath = (f: Pick<Festival, "slug">, collection?: string) =>
  `/festivals/${f.slug}${collection ? `/${collection}` : ""}`;

/** Small festival pictures from the picture library (decoration only). */
export function FestivalPictures({ festival, size = 56 }: { festival: Festival; size?: number }) {
  return (
    <span className="flex shrink-0 gap-2" aria-hidden="true">
      {festival.pictures.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element -- tiny static line-art SVGs
        <img key={p} src={`/art/${p}.svg`} alt="" width={size} height={size} />
      ))}
    </span>
  );
}

/** Links to a festival's collections ("Tracing · 50"), only those with sheets. */
export function CollectionChips({
  festival,
  counts,
  current,
}: {
  festival: Festival;
  counts: Record<string, number>;
  current?: string;
}) {
  const shown = festival.collections.filter((c) => (counts[c.category] ?? 0) > 0);
  if (!shown.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {shown.map((c) => (
        <li key={c.slug}>
          <Link
            href={festivalPath(festival, c.slug)}
            aria-current={c.slug === current ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 font-semibold ${
              c.slug === current ? "border-crayon bg-crayon text-white" : "border-edge bg-sheet hover:border-crayon"
            }`}
          >
            <Sp>{c.label}</Sp>
            <span className={c.slug === current ? "text-white/80" : "text-pencil"}>· {counts[c.category]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Home page block for a festival that is on now. */
export function FestivalHomeBlock({ festival, summary }: { festival: Festival; summary: FestivalSummary }) {
  const id = `festival-${festival.slug}`;
  return (
    <section aria-labelledby={id} className="mt-12">
      <div className="paper flex flex-col gap-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-margin text-[0.9rem] font-bold tracking-wide uppercase">On now</p>
            <h2 id={id} className="text-[1.8rem]">
              <span className="highlight">{festival.home.heading}</span>
            </h2>
            <p className="text-pencil mt-1">
              <Sp>{festival.home.text}</Sp> {summary.counts.total.toLocaleString("en-GB")} free sheets.
            </p>
          </div>
          <FestivalPictures festival={festival} />
        </div>
        <CollectionChips festival={festival} counts={summary.counts.byCategory} />
        <SheetGrid sheets={summary.sheets} />
        <ButtonLink href={festivalPath(festival)} className="self-start">
          See all {festival.name} printables
        </ButtonLink>
      </div>
    </section>
  );
}
