/**
 * Region logic in one place: detection, switching, spelling and grade names.
 * Client-safe (no server imports). Server helpers: ./server.ts. Prices: ./prices.ts.
 */
import {
  AGE_GROUPS,
  DEFAULT_REGION,
  EU_COUNTRIES,
  REGIONS,
  REGION_CODES,
  type AgeGroup,
  type Region,
  type RegionCode,
  type Spelling,
} from "@/config/regions";

export const REGION_COOKIE = "tt-region";
/**
 * Set ("1") while the region was picked automatically from the location. Cleared when
 * the visitor picks a region or signs in with a saved one; then location no longer changes it.
 */
export const REGION_AUTO_COOKIE = "tt-region-auto";

/**
 * Country headers added by hosts and CDNs, first match wins. No IP lookup service is
 * called: the host already knows the country, so nothing is sent to a third party.
 */
export const GEO_COUNTRY_HEADERS = [
  "x-vercel-ip-country", // Vercel
  "cf-ipcountry", // Cloudflare
  "cloudfront-viewer-country", // AWS CloudFront
  "x-appengine-country", // Google App Engine / Cloud Run behind a load balancer
  "fastly-geo-country", // Fastly (custom VCL)
  "x-country-code", // Nginx/Caddy GeoIP or another proxy
] as const;

/**
 * The visitor's country (ISO "GB", "IN"…) from host headers, or null.
 * In development, `DEV_GEO_COUNTRY=IN` in .env pretends to be in that country.
 */
export function requestCountry(get: (name: string) => string | null | undefined): string | null {
  if (process.env.NODE_ENV !== "production" && process.env.DEV_GEO_COUNTRY) return process.env.DEV_GEO_COUNTRY.trim().toUpperCase();
  for (const name of GEO_COUNTRY_HEADERS) {
    const v = get(name)?.trim().toUpperCase();
    // XX = unknown, T1 = Tor (Cloudflare); treat both as "no country".
    if (v && /^[A-Z]{2}$/.test(v) && v !== "XX" && v !== "T1") return v;
  }
  return null;
}
/** One year. The cookie only holds "uk" / "us" / "eu" / "in". */
export const REGION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** Readable by the browser so labels can switch instantly; holds no personal data. */
export const regionCookieOptions = {
  path: "/",
  maxAge: REGION_COOKIE_MAX_AGE,
  sameSite: "lax" as const,
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
};

/**
 * Hindi worksheets are shown only to visitors in India (region "in"). Elsewhere lists,
 * menus and rows show English sheets only. Direct links to Hindi pages still work
 * (search engines crawl from outside India, and shared links must not break).
 */
export const showsHindi = (code: RegionCode | null | undefined) => code === "in";
/** Content languages listed for a region. */
export const regionLanguages = (code: RegionCode | null | undefined): string[] => (showsHindi(code) ? ["en", "hi"] : ["en"]);

export const isRegionCode = (v: unknown): v is RegionCode => typeof v === "string" && (REGION_CODES as string[]).includes(v);

/** Country (ISO 3166) → region. GB → UK, US → USA, EU members → EU, IN → India, others → USA. */
export function regionFromCountry(country: string | null | undefined): RegionCode {
  const c = country?.trim().toUpperCase();
  if (!c) return DEFAULT_REGION;
  if (c === "GB" || c === "UK") return "uk";
  if (c === "IN") return "in";
  if (c === "US") return "us";
  if (EU_COUNTRIES.has(c)) return "eu";
  return DEFAULT_REGION;
}

/**
 * Reads anything we may have stored: a region code ("uk"), an older country code
 * ("GB", "IN"), or an old currency cookie ("INR", "EUR"). Unknown → null.
 */
export function parseRegion(value: string | null | undefined): RegionCode | null {
  if (!value) return null;
  const v = value.trim();
  if (isRegionCode(v.toLowerCase())) return v.toLowerCase() as RegionCode;
  const up = v.toUpperCase();
  if (up === "INR") return "in";
  if (up === "EUR") return "eu";
  if (up === "GBP") return "uk";
  if (up === "USD") return "us";
  if (/^[A-Z]{2}$/.test(up)) return regionFromCountry(up);
  return null;
}

/** Reads a country code from an Accept-Language header ("en-IN,en;q=0.9" → "IN"). */
export function regionFromAcceptLanguage(header: string | null | undefined): string | null {
  if (!header) return null;
  for (const part of header.split(",")) {
    const tag = part.split(";")[0]!.trim();
    const match = /^[a-z]{2,3}-([A-Z]{2})$/i.exec(tag);
    if (match) return match[1]!.toUpperCase();
  }
  return null;
}

/**
 * First match wins: saved choice (cookie, or the old currency cookie) → Vercel geo
 * country → browser language → USA.
 * Signed-in users' profile region is copied into the cookie when they sign in.
 */
export function detectRegion(input: { cookie?: string | null; country?: string | null; acceptLanguage?: string | null; legacyCurrency?: string | null }): RegionCode {
  return (
    parseRegion(input.cookie) ??
    // The old INR/EUR switch was a manual choice too.
    parseRegion(input.legacyCurrency) ??
    (input.country ? regionFromCountry(input.country) : null) ??
    (regionFromAcceptLanguage(input.acceptLanguage) ? regionFromCountry(regionFromAcceptLanguage(input.acceptLanguage)) : null) ??
    DEFAULT_REGION
  );
}

export const region = (code: RegionCode | null | undefined): Region => REGIONS[code ?? DEFAULT_REGION];

/** Default paper for a region code or a country code ("US" → Letter). */
export function defaultPaperSize(value: string | null | undefined): "A4" | "LETTER" {
  return region(parseRegion(value)).paper;
}

// ───────── Grade names ─────────

export const ageGroupFromSlug = (slug: string): AgeGroup | null =>
  (Object.entries(AGE_GROUPS).find(([, g]) => g.slug === slug)?.[0] as AgeGroup | undefined) ?? null;

/** "3-4" → "Nursery" (UK) / "Preschool" (USA) / "Nursery" (India). */
export function gradeName(slug: string, code: RegionCode | null | undefined): string | null {
  const key = ageGroupFromSlug(slug);
  return key ? region(code).grades[key] : null;
}

/** Local names for a range of ages, e.g. 3–5 → "Nursery, Reception". */
export function gradeNamesForAges(min: number, max: number, code: RegionCode | null | undefined): string {
  const names = Object.entries(AGE_GROUPS)
    .filter(([, g]) => g.min >= min && g.max <= max)
    .map(([k]) => region(code).grades[k as AgeGroup]);
  return [...new Set(names)].join(", ");
}

// ───────── Spelling ─────────

/** British → American. Whole words only; case is kept ("Colour" → "Color"). */
const US_WORDS: Record<string, string> = {
  colour: "color",
  colours: "colors",
  coloured: "colored",
  colouring: "coloring",
  colourful: "colorful",
  maths: "math",
  favourite: "favorite",
  favourites: "favorites",
  centre: "center",
  centres: "centers",
  grey: "gray",
  practise: "practice",
  practising: "practicing",
  recognise: "recognize",
  recognising: "recognizing",
  organise: "organize",
  organised: "organized",
  personalised: "personalized",
  personalise: "personalize",
  behaviour: "behavior",
  neighbour: "neighbor",
  aeroplane: "airplane",
  aeroplanes: "airplanes",
  mum: "mom",
  jewellery: "jewelry",
  licence: "license",
  catalogue: "catalog",
  programme: "program",
  pyjamas: "pajamas",
  tyre: "tire",
  tyres: "tires",
};
const US_RE = new RegExp(`\\b(${Object.keys(US_WORDS).join("|")})\\b`, "gi");

function keepCase(from: string, to: string) {
  if (from === from.toUpperCase()) return to.toUpperCase();
  if (from[0] === from[0]!.toUpperCase()) return to[0]!.toUpperCase() + to.slice(1);
  return to;
}

/** Spells English text for a region (en-GB and en-IN use British spelling). */
export function spell(text: string, spelling: Spelling | RegionCode | null | undefined): string {
  const s = spelling && isRegionCode(spelling) ? REGIONS[spelling].spelling : spelling;
  if (s !== "en-US" || !text) return text;
  return text.replace(US_RE, (w) => keepCase(w, US_WORDS[w.toLowerCase()]!));
}

// ───────── Money ─────────

/** Formats an amount in the smallest unit (pence, cents, paise). ₹1,490 / £39 / $4.99. */
export function formatMoney(amount: number, currency: string, locale?: string) {
  const loc = locale ?? Object.values(REGIONS).find((r) => r.currency === currency)?.locale ?? "en-GB";
  return new Intl.NumberFormat(loc, {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

export { REGIONS, REGION_CODES, DEFAULT_REGION, type RegionCode, type Region };

// ───────── SEO ─────────

/** hreflang alternates for the region landing pages (worksheet URLs stay the same everywhere). */
export function regionAlternates(): Record<string, string> {
  return {
    ...Object.fromEntries(REGION_CODES.map((c) => [REGIONS[c].hreflang, `/${c}`])),
    "x-default": "/",
  };
}
