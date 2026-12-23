import Form from "next/form";
import { Suspense } from "react";
import { SearchFestivalCallout } from "@/components/festivals/festival-parts";
import Link from "next/link";
import { getSectionCounts, getTaxonomy, listWorksheets, type LibraryFilters } from "@/lib/worksheets/queries";
import { libraryHref, parseLibraryParams } from "@/lib/worksheets/params";
import { SheetGrid } from "./sheet-thumb";
import { ENABLED_LANGUAGES } from "@/config/languages";
import { FiltersToggle } from "./filters-toggle";
import { GradeOptions } from "@/components/region/regional-text";
import { getRegion } from "@/lib/region/server";
import { regionLanguages, showsHindi } from "@/lib/region";

type Fixed = Pick<LibraryFilters, "category" | "age" | "section" | "language" | "tags">;
type Props = {
  /** Path the filter form submits to, e.g. "/worksheets" or "/age/3-4". */
  basePath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  /** Filters fixed by the page (activity page, section page, age page). */
  fixed?: Fixed;
};

const selectClass =
  "min-h-12 w-full rounded-lg border-2 border-edge bg-sheet px-3 text-[1rem] text-ink hover:border-ink/30 focus-visible:border-crayon";

export async function Library({ basePath, searchParams, fixed = {} }: Props) {
  const region = await getRegion();
  const hindi = showsHindi(region.code);
  const filters: LibraryFilters = { ...parseLibraryParams(await searchParams), ...fixed };
  // Outside India: English sheets only (a Hindi section page fixes its own language).
  if (!hindi && !fixed.language && !fixed.section) {
    delete filters.language;
    filters.languages = regionLanguages(region.code);
  }
  const [{ grades, categories, skills, sections }, counts, result] = await Promise.all([
    getTaxonomy(),
    getSectionCounts(),
    listWorksheets(filters),
  ]);
  const hasFilters = Boolean(
    (!fixed.age && filters.age) ||
    (!fixed.category && filters.category) ||
    (!fixed.section && filters.section) ||
    (!fixed.language && filters.language) ||
    filters.skill ||
    filters.q,
  );
  const activeFilters = [
    !fixed.age && filters.age,
    !fixed.section && filters.section,
    !fixed.language && filters.language,
    filters.skill,
    filters.sort === "popular",
  ].filter(Boolean).length;
  // Section choices: only those inside the current activity, if one is fixed.
  const sectionOptions = sections.filter(
    (s) =>
      (!fixed.category || s.categorySlug === fixed.category) &&
      (!filters.language || s.language === filters.language) &&
      (hindi || s.language === "en"),
  );

  return (
    <div className="flex flex-col gap-8">
      <Form
        action={basePath}
        className="paper grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
      >
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="q" className="font-semibold">
            Search
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="e.g. letter B, maze, apples"
            className={`${selectClass} placeholder:text-pencil/70`}
          />
        </div>
        <FiltersToggle startOpen={activeFilters > 0} activeCount={activeFilters}>
          {!fixed.age ? (
            <Select id="age" label="Age" value={filters.age} options={[]} all="All ages">
              <GradeOptions
                grades={grades.map((g) => ({ slug: g.slug, name: g.name, fallback: g.localNames.split(" · ")[0]! }))}
              />
            </Select>
          ) : null}
          {!fixed.language && hindi ? (
            <Select
              id="lang"
              label="Language"
              value={filters.language}
              options={ENABLED_LANGUAGES.map((l) => [l.code, l.code === "en" ? "English" : `${l.native} (${l.name})`])}
              all="All languages"
            />
          ) : null}
          {!fixed.section ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="type" className="font-semibold">
                Type of sheet
              </label>
              <select id="type" name="type" defaultValue={filters.section ?? ""} className={selectClass}>
                <option value="">{fixed.category ? "All types" : "All activities"}</option>
                {categories
                  .filter((c) => !fixed.category || c.slug === fixed.category)
                  .map((c) => (
                    <optgroup key={c.slug} label={c.name}>
                      {sectionOptions
                        .filter((s) => s.categorySlug === c.slug)
                        .map((s) => (
                          <option key={s.slug} value={s.slug}>
                            {s.nativeName ? `${s.nativeName} · ${s.name}` : s.name} ({counts.sections[s.slug] ?? 0})
                          </option>
                        ))}
                    </optgroup>
                  ))}
              </select>
            </div>
          ) : null}
          <Select
            id="skill"
            label="Skill"
            value={filters.skill}
            options={skills.map((s) => [s.slug, s.name])}
            all="All skills"
          />
          <Select
            id="sort"
            label="Sort by"
            value={filters.sort}
            options={[
              ["newest", "Newest"],
              ["popular", "Most downloaded"],
            ]}
          />
        </FiltersToggle>
        <button
          type="submit"
          className="bg-crayon font-display hover:bg-crayon-dark min-h-12 rounded-lg px-5 font-semibold whitespace-nowrap text-white sm:col-span-2 lg:col-span-1"
        >
          Show sheets
        </button>
      </Form>

      {/* "santa", "christmas colouring"…: a box to the festival's printables (not on festival pages). */}
      {filters.q && !fixed.tags ? (
        <Suspense>
          <SearchFestivalCallout q={filters.q} />
        </Suspense>
      ) : null}

      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-pencil" role="status">
          {result.total.toLocaleString("en-GB")} {result.total === 1 ? "sheet" : "sheets"}
          {filters.q ? ` for “${filters.q}”` : ""}
          {result.pageCount > 1 ? ` · page ${result.page} of ${result.pageCount}` : ""}
        </p>
        {hasFilters ? (
          <Link href={basePath} className="text-crayon font-semibold underline underline-offset-2">
            Clear filters
          </Link>
        ) : null}
      </div>

      {result.items.length ? (
        <SheetGrid sheets={result.items} priorityCount={4} />
      ) : (
        <div className="paper p-8 text-center">
          <p className="font-display text-xl font-semibold">No sheets match these filters yet.</p>
          <p className="text-pencil mt-2">Try a different skill, or clear the search.</p>
          <Link href={basePath} className="text-crayon mt-4 inline-block font-semibold underline">
            Show all sheets
          </Link>
        </div>
      )}

      {result.pageCount > 1 ? (
        <Pagination
          basePath={basePath}
          filters={filters}
          page={result.page}
          pageCount={result.pageCount}
          fixed={fixed}
        />
      ) : null}
    </div>
  );
}

/** "Counting · 150 sheets" chips linking to each section of an activity. */
export async function SectionChips({ category, current }: { category: string; current?: string }) {
  const [{ sections }, counts, region] = await Promise.all([getTaxonomy(), getSectionCounts(), getRegion()]);
  const hindi = showsHindi(region.code);
  // Outside India Hindi sections are left out (unless you are on one of them).
  const list = sections.filter(
    (s) => s.categorySlug === category && (hindi || s.language === "en" || s.slug === current),
  );
  const allCount = hindi
    ? (counts.categories[category] ?? 0)
    : list.filter((s) => s.language === "en").reduce((n, s) => n + (counts.sections[s.slug] ?? 0), 0);
  return (
    <nav aria-label="Types of sheet" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href={`/worksheets/${category}`}
            aria-current={!current ? "page" : undefined}
            className="border-edge bg-sheet hover:border-crayon aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon inline-flex min-h-11 items-center rounded-full border-2 px-4 font-semibold"
          >
            All · {allCount.toLocaleString("en-GB")}
          </Link>
        </li>
        {list.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/worksheets/${category}/${s.slug}`}
              aria-current={current === s.slug ? "page" : undefined}
              className="border-edge bg-sheet hover:border-crayon aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon inline-flex min-h-11 items-center rounded-full border-2 px-4 font-semibold"
            >
              {s.name} · {(counts.sections[s.slug] ?? 0).toLocaleString("en-GB")}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Select({
  id,
  label,
  value,
  options,
  all,
  children,
}: {
  id: string;
  label: string;
  value?: string;
  options: [string, string][];
  all?: string;
  /** Client-rendered options (region-specific names). */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select id={id} name={id} defaultValue={value ?? ""} className={selectClass}>
        {all ? <option value="">{all}</option> : null}
        {children}
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

/** First, last, and two pages either side of the current one. Works for any number of pages. */
function pageWindow(page: number, count: number) {
  const pages = new Set([1, count, page - 2, page - 1, page, page + 1, page + 2].filter((p) => p >= 1 && p <= count));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

function Pagination({
  basePath,
  filters,
  page,
  pageCount,
  fixed,
}: {
  basePath: string;
  filters: LibraryFilters;
  page: number;
  pageCount: number;
  fixed: Fixed;
}) {
  // Fixed filters live in the path, not the query string.
  const own = {
    ...filters,
    category: fixed.category ? undefined : filters.category,
    age: fixed.age ? undefined : filters.age,
    section: fixed.section ? undefined : filters.section,
  };
  const link = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 px-3 font-semibold";
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={libraryHref(basePath, own, { page: page - 1 })}
          className={`${link} border-edge bg-sheet hover:border-crayon`}
          rel="prev"
        >
          Previous
        </Link>
      ) : null}
      {pageWindow(page, pageCount).map((p, i) =>
        p === "gap" ? (
          <span key={`gap${i}`} className="text-pencil px-1" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={libraryHref(basePath, own, { page: p })}
            aria-current={p === page ? "page" : undefined}
            aria-label={`Page ${p}`}
            className={`${link} ${p === page ? "border-crayon bg-crayon text-white" : "border-edge bg-sheet hover:border-crayon"}`}
          >
            {p}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link
          href={libraryHref(basePath, own, { page: page + 1 })}
          className={`${link} border-edge bg-sheet hover:border-crayon`}
          rel="next"
        >
          Next
        </Link>
      ) : null}
    </nav>
  );
}
