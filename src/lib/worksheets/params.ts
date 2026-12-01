import type { LibraryFilters } from "./queries";
import { isEnabledLanguage } from "@/config/languages";

type SP = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const slug = (v: string | undefined) => (v && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined);

/** Turns URL search params into safe library filters. */
export function parseLibraryParams(sp: SP): LibraryFilters {
  const page = Number(one(sp.page));
  const sort = one(sp.sort);
  return {
    age: slug(one(sp.age)),
    category: slug(one(sp.activity)),
    section: slug(one(sp.type)),
    skill: slug(one(sp.skill)),
    language: isEnabledLanguage(one(sp.lang)) ? one(sp.lang) : undefined,
    q: one(sp.q)?.trim().slice(0, 80) || undefined,
    sort: sort === "popular" ? "popular" : "newest",
    page: Number.isInteger(page) && page > 0 && page < 1000 ? page : 1,
  };
}

/** Builds a library URL from filters (only non-default values). */
export function libraryHref(base: string, f: LibraryFilters, overrides: Partial<LibraryFilters> = {}) {
  const merged = { ...f, ...overrides };
  const params = new URLSearchParams();
  if (merged.age) params.set("age", merged.age);
  if (merged.category) params.set("activity", merged.category);
  if (merged.section) params.set("type", merged.section);
  if (merged.skill) params.set("skill", merged.skill);
  if (merged.language) params.set("lang", merged.language);
  if (merged.q) params.set("q", merged.q);
  if (merged.sort === "popular") params.set("sort", "popular");
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
