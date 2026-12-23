import Link from "next/link";
import { festivalBySlug, festivalForQuery, festivalForTags, type Festival } from "@/config/festivals";
import { getShowingFestivals, type FestivalSummary } from "@/lib/festivals/queries";
import { getTaggedCounts, getTaggedSheets } from "@/lib/worksheets/queries";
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

/** A light box that points to festival sheets ("Christmas tracing worksheets: 50 sheets →"). */
export function FestivalCallout({
  festival,
  href,
  title,
  text,
}: {
  festival: Festival;
  href: string;
  title: string;
  text: string;
}) {
  return (
    <Link href={href} className="paper hover:border-crayon group flex items-center gap-4 p-4">
      <FestivalPictures festival={{ ...festival, pictures: festival.pictures.slice(0, 1) }} size={48} />
      <span className="min-w-0">
        <span className="font-display group-hover:text-crayon block text-[1.15rem] font-semibold">
          <Sp>{title}</Sp> →
        </span>
        <span className="text-pencil block">
          <Sp>{text}</Sp>
        </span>
      </span>
    </Link>
  );
}

/** On an activity page (Letter tracing…): the festival on now's sheets for that activity. */
export async function CategoryFestivalCallouts({ category }: { category: string }) {
  const boxes = (await getShowingFestivals()).flatMap((s) => {
    const f = festivalBySlug(s.slug);
    const c = f?.collections.find((x) => x.category === category);
    const n = s.counts.byCategory[category] ?? 0;
    return f && c && n ? [{ f, c, n }] : [];
  });
  if (!boxes.length) return null;
  return (
    <div className="mb-6 flex flex-col gap-3">
      {boxes.map(({ f, c, n }) => (
        <FestivalCallout
          key={f.slug}
          festival={f}
          href={festivalPath(f, c.slug)}
          title={c.h1}
          text={`${n} free sheets for ${f.name}.`}
        />
      ))}
    </div>
  );
}

/** Activity words in a search, so "christmas colouring" goes straight to the colouring collection. */
const SEARCH_ACTIVITY: [RegExp, string][] = [
  [/\bcolou?r/, "drawing"],
  [/\btrac|\bwrit|\bletter|\bword/, "tracing"],
  [/\bcount|\bmath|\bnumber|\badd|\bsum/, "counting"],
  [/\bpuzzle|\bdot|\bmatch|\bmaze/, "puzzles"],
];

/**
 * Above search results for "santa", "christmas colouring"…: a box to the festival's printables.
 * Shown all year (people search for Christmas sheets in July too).
 */
export async function SearchFestivalCallout({ q }: { q?: string }) {
  const f = festivalForQuery(q);
  if (!f) return null;
  const counts = await getTaggedCounts(f.tags);
  if (!counts.total) return null;
  const activity = SEARCH_ACTIVITY.find(([re]) => re.test(q!.toLowerCase()))?.[1];
  const c = f.collections.find((x) => x.category === activity && (counts.byCategory[x.category] ?? 0) > 0);
  return c ? (
    <FestivalCallout
      festival={f}
      href={festivalPath(f, c.slug)}
      title={`See all ${c.h1.toLowerCase().replace(/^christmas/i, f.name)}`}
      text={`${counts.byCategory[c.category]} free sheets, ready to print.`}
    />
  ) : (
    <FestivalCallout
      festival={f}
      href={festivalPath(f)}
      title={`See all ${f.name} printables`}
      text={`${counts.total.toLocaleString("en-GB")} free sheets: tracing, colouring, counting and puzzles.`}
    />
  );
}

/** On a festival sheet's page: more sheets from the same festival. */
export async function MoreFestivalSheets({ tags, excludeId }: { tags: string[]; excludeId: string }) {
  const f = festivalForTags(tags);
  if (!f) return null;
  const sheets = (await getTaggedSheets(f.tags, { limit: 5 })).filter((s) => s.id !== excludeId).slice(0, 4);
  if (!sheets.length) return null;
  return (
    <section aria-labelledby="more-festival" className="mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="more-festival" className="text-[1.7rem]">
          More {f.name} printables
        </h2>
        <Link href={festivalPath(f)} className="text-crayon font-semibold underline underline-offset-2">
          See all {f.name} printables
        </Link>
      </div>
      <div className="mt-5">
        <SheetGrid sheets={sheets} />
      </div>
    </section>
  );
}
