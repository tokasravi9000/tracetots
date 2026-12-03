/**
 * Admin reports: the filters that live in the URL (?tab=&range=&from=&to=&bucket=…).
 * Pure functions, no server imports, so they are unit-tested and usable anywhere.
 * All dates are UTC. Ranges are half-open: start <= t < end.
 */

export const RANGES = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "year", label: "This year" },
  { key: "custom", label: "Custom" },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

export const TABS = [
  { key: "users", label: "Users" },
  { key: "downloads", label: "Downloads" },
  { key: "worksheets", label: "Worksheets" },
  { key: "regions", label: "Regions" },
] as const;
export type TabKey = (typeof TABS)[number]["key"];

export const BUCKETS = ["day", "week", "month"] as const;
export type Bucket = (typeof BUCKETS)[number];

/** Columns the Users table can sort by. Keys are safe: they map to fixed SQL in queries.ts. */
export const USER_SORTS = [
  "name",
  "email",
  "region",
  "createdAt",
  "lastLoginAt",
  "downloads",
  "periodDownloads",
] as const;
export type UserSort = (typeof USER_SORTS)[number];

export const REPORT_PAGE_SIZE = 25;
/** More bars than this and the chart switches to a coarser bucket. */
const MAX_BUCKETS = 400;
const DAY = 86_400_000;
const MAX_SPAN_DAYS = 366 * 5;

export type Period = { start: Date; end: Date };
export type ReportFilters = {
  tab: TabKey;
  range: RangeKey;
  /** The selected period and the one of the same length just before it. */
  period: Period;
  previous: Period;
  days: number;
  bucket: Bucket;
  /** Custom range as typed (YYYY-MM-DD, inclusive), for the form. */
  from: string;
  to: string;
  q: string;
  sort: UserSort;
  dir: "asc" | "desc";
  page: number;
  zpage: number;
};

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);
const pick = <T extends string>(v: string | undefined, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

export const startOfUtcDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function parseDay(v: string | undefined): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || isoDay(d) !== v ? null : d; // rejects 2026-02-31
}

/** The period for a preset (or custom from/to, inclusive) as of `now`. */
export function periodFor(range: RangeKey, now: Date, from?: string, to?: string): Period {
  const tomorrow = new Date(startOfUtcDay(now).getTime() + DAY);
  const back = (days: number) => ({ start: new Date(tomorrow.getTime() - days * DAY), end: tomorrow });
  switch (range) {
    case "today":
      return back(1);
    case "7d":
      return back(7);
    case "90d":
      return back(90);
    case "year":
      return { start: new Date(Date.UTC(now.getUTCFullYear(), 0, 1)), end: tomorrow };
    case "custom": {
      let a = parseDay(from);
      let b = parseDay(to);
      if (!a || !b) return back(30);
      if (a > b) [a, b] = [b, a];
      const end = new Date(b.getTime() + DAY);
      const start =
        end.getTime() - a.getTime() > MAX_SPAN_DAYS * DAY ? new Date(end.getTime() - MAX_SPAN_DAYS * DAY) : a;
      return { start, end };
    }
    default:
      return back(30);
  }
}

export const previousPeriod = (p: Period): Period => ({
  start: new Date(p.start.getTime() - (p.end.getTime() - p.start.getTime())),
  end: p.start,
});

/** Start of the day/week (Monday)/month containing d, in UTC (same as Postgres date_trunc). */
export function truncate(d: Date, bucket: Bucket): Date {
  const day = startOfUtcDay(d);
  if (bucket === "day") return day;
  if (bucket === "month") return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const offset = (day.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(day.getTime() - offset * DAY);
}

function step(d: Date, bucket: Bucket): Date {
  if (bucket === "day") return new Date(d.getTime() + DAY);
  if (bucket === "week") return new Date(d.getTime() + 7 * DAY);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

/** Every bucket start from the period's start to its end, so empty buckets show as 0. */
export function bucketStarts(p: Period, bucket: Bucket): Date[] {
  const out: Date[] = [];
  for (let d = truncate(p.start, bucket); d < p.end && out.length <= MAX_BUCKETS * 2; d = step(d, bucket)) out.push(d);
  return out;
}

/** Day buckets up to a month, weeks up to ~6 months, months beyond. */
export const defaultBucket = (days: number): Bucket => (days <= 31 ? "day" : days <= 183 ? "week" : "month");

export function parseFilters(sp: Params, now = new Date()): ReportFilters {
  const range = pick(
    one(sp.range),
    RANGES.map((r) => r.key),
    "30d",
  );
  const period = periodFor(range, now, one(sp.from), one(sp.to));
  const days = Math.round((period.end.getTime() - period.start.getTime()) / DAY);
  let bucket = pick(one(sp.bucket), BUCKETS, defaultBucket(days));
  if (bucket === "day" && days > MAX_BUCKETS) bucket = "week";
  if (bucket === "week" && days / 7 > MAX_BUCKETS) bucket = "month";
  const int = (v: string | undefined) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 && n < 1e6 ? n : 1;
  };
  return {
    tab: pick(
      one(sp.tab),
      TABS.map((t) => t.key),
      "users",
    ),
    range,
    period,
    previous: previousPeriod(period),
    days,
    bucket,
    from: range === "custom" ? isoDay(period.start) : "",
    to: range === "custom" ? isoDay(new Date(period.end.getTime() - DAY)) : "",
    q: (one(sp.q) ?? "").trim().slice(0, 80),
    sort: pick(one(sp.sort), USER_SORTS, "createdAt"),
    dir: one(sp.dir) === "asc" ? "asc" : "desc",
    page: int(one(sp.page)),
    zpage: int(one(sp.zpage)),
  };
}

/** Query string for a report URL: the current filters with some values changed. Drops defaults. */
export function reportQuery(f: ReportFilters, over: Partial<Record<string, string | number | undefined>> = {}) {
  const base: Record<string, string | number | undefined> = {
    tab: f.tab === "users" ? undefined : f.tab,
    range: f.range === "30d" ? undefined : f.range,
    from: f.from || undefined,
    to: f.to || undefined,
    bucket: f.bucket === defaultBucket(f.days) ? undefined : f.bucket,
    q: f.q || undefined,
    sort: f.sort === "createdAt" ? undefined : f.sort,
    dir: f.dir === "desc" ? undefined : f.dir,
    page: f.page > 1 ? f.page : undefined,
    zpage: f.zpage > 1 ? f.zpage : undefined,
  };
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...over })) if (v !== undefined && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
}

/** "1 Dec", "w/c 1 Dec", "Dec 2026". */
export function bucketLabel(iso: string, bucket: Bucket) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (bucket === "month") return d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
  const s = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return bucket === "week" ? `w/c ${s}` : s;
}

/** "the previous 30 days" / "the previous day". */
export const previousLabel = (days: number) => (days === 1 ? "the day before" : `the previous ${days} days`);

/** Percentage change, or null when there is nothing to compare with. */
export function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}
