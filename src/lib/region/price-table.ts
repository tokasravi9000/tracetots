/** Pure price helpers (tested). The DB-backed lookup is in ./prices.ts. */
import { DEFAULT_PRICES, PACK_TIER_ITEM, PLAN_ITEM, type PriceItem } from "@/config/prices";
import { REGIONS, REGION_FOR_CURRENCY, type Currency, type RegionCode } from "@/config/regions";
import { formatMoney, regionFromCountry } from "./index";

export type PriceTable = Record<PriceItem, Record<RegionCode, number>>;

/** Defaults with admin overrides on top. */
export function mergePrices(rows: { item: string; region: string; amount: number }[]): PriceTable {
  const table = structuredClone(DEFAULT_PRICES) as PriceTable;
  for (const r of rows) {
    if (r.item in table && r.region in REGIONS && Number.isInteger(r.amount) && r.amount > 0) {
      table[r.item as PriceItem][r.region as RegionCode] = r.amount;
    }
  }
  return table;
}

export const planItem = (plan: "PREMIUM" | "SCHOOL", interval: "month" | "year"): PriceItem | null =>
  (PLAN_ITEM[plan] as Partial<Record<"month" | "year", PriceItem>>)[interval] ?? null;

export const packItem = (tier: string): PriceItem => PACK_TIER_ITEM[tier] ?? "pack_small";

/** Yearly saving vs 12 × monthly, in whole months ("2 months free"). */
export function yearlyMonthsFree(t: PriceTable, code: RegionCode) {
  const m = t.premium_month[code];
  return Math.max(0, Math.round((m * 12 - t.premium_year[code]) / m));
}

/** "£3.99" / "$4.99 + tax". */
export function priceLabel(amount: number, code: RegionCode) {
  const r = REGIONS[code];
  return formatMoney(amount, r.currency, r.locale);
}

// ───────── Checkout currency check ─────────

export type CurrencyCheck =
  | { ok: true }
  | { ok: false; billingRegion: RegionCode; message: string };

/**
 * The region switcher only changes which prices are shown. At checkout the currency must
 * match the billing country: GB → GBP, US → USD, EU → EUR, IN → INR (Razorpay is India
 * only). Other countries pay in USD.
 */
export function checkCheckoutCurrency(currency: Currency, billingCountry: string | null | undefined): CurrencyCheck {
  if (!billingCountry) return { ok: true }; // unknown (e.g. local dev): the provider-side check still runs
  const billingRegion = regionFromCountry(billingCountry);
  if (REGION_FOR_CURRENCY[currency] === billingRegion) return { ok: true };
  const r = REGIONS[billingRegion];
  return {
    ok: false,
    billingRegion,
    message:
      currency === "INR"
        ? `Rupee payments (UPI, netbanking) are for billing addresses in India. Your local price is in ${r.currency}.`
        : `Prices in ${currency} are for billing addresses in ${REGIONS[REGION_FOR_CURRENCY[currency]].name}. For ${r.name === "United States" ? "your country" : r.name}, the price is in ${r.currency}.`,
  };
}
