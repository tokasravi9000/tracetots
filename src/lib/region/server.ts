import "server-only";
import { cookies, headers } from "next/headers";
import { REGIONS, type Region } from "@/config/regions";
import { REGION_COOKIE, detectRegion, requestCountry } from "./index";

/** Cookie set by the old INR/EUR switch (read once, then replaced by tt-region). */
export const LEGACY_CURRENCY_COOKIE = "tt-currency";

/** The visitor's region. Reads cookies/headers, so call it inside a Suspense boundary. */
export async function getRegion(): Promise<Region & { country: string | null }> {
  const [c, h] = await Promise.all([cookies(), headers()]);
  const country = requestCountry((n) => h.get(n));
  const code = detectRegion({
    cookie: c.get(REGION_COOKIE)?.value,
    legacyCurrency: c.get(LEGACY_CURRENCY_COOKIE)?.value,
    country,
    acceptLanguage: h.get("accept-language"),
  });
  return { ...REGIONS[code], country };
}

export { regionCookieOptions } from "./index";

/** The visitor's country from host geo headers (see GEO_COUNTRY_HEADERS). */
export async function getRequestCountry() {
  const h = await headers();
  return requestCountry((n) => h.get(n));
}
