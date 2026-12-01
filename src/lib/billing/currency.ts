import "server-only";
import { getRegion } from "@/lib/region/server";

/** The visitor's currency comes from their region (switcher cookie → geo → USA). */
export async function detectCurrency() {
  const region = await getRegion();
  return { currency: region.currency, region, country: region.country };
}
