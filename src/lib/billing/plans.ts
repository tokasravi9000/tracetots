import "server-only";
import { db } from "@/lib/db";
import { PLAN_COPY, type Currency, type Interval, type PlanCode } from "@/config/pricing";
import { DEFAULT_PRICES, PRICE_ITEMS, type PriceItem } from "@/config/prices";
import { REGIONS, REGION_FOR_CURRENCY, type RegionCode } from "@/config/regions";
import { mergePrices, planItem } from "@/lib/region/price-table";
import { providerFor } from "@/lib/payments";

const INTERVAL = { month: "MONTH", year: "YEAR" } as const;

/** Prices straight from the database (no cache): used at checkout and in scripts. */
export async function freshPriceTable() {
  return mergePrices(await db.regionPrice.findMany({ select: { item: true, region: true, amount: true } }));
}

/**
 * The Plan row for code/interval/currency, with the CURRENT regional amount.
 * Existing subscriptions keep their own price (Subscription.priceAmount and the
 * provider price they were created with).
 */
export async function findPlan(code: Exclude<PlanCode, "FREE">, interval: Interval, currency: Currency) {
  const item = planItem(code, interval);
  if (!item) return null;
  const region = REGION_FOR_CURRENCY[currency];
  const amount = (await freshPriceTable())[item][region];
  return db.plan.upsert({
    where: { code_interval_currency: { code, interval: INTERVAL[interval], currency } },
    update: { amount, active: true },
    create: { code, interval: INTERVAL[interval], currency, amount },
  });
}

/** Older .env plan IDs, valid only for the amount they were created with (the default). */
const LEGACY_ENV: Partial<Record<`${PriceItem}:${Currency}`, string>> = {
  "premium_month:INR": "RAZORPAY_PLAN_PREMIUM_MONTHLY",
  "premium_year:INR": "RAZORPAY_PLAN_PREMIUM_YEARLY",
  "school_year:INR": "RAZORPAY_PLAN_SCHOOL_YEARLY",
};

/**
 * Stripe Price / Razorpay plan for a recurring item at its current amount. Uses (in order)
 * the saved ref for this amount, an .env ID (STRIPE_PRICE_<ITEM>_<CUR>), or creates one
 * through the provider API and saves it. One provider price per currency and amount.
 */
export async function providerPriceRef(item: PriceItem, code: RegionCode, interval: Interval): Promise<string | null> {
  const r = REGIONS[code];
  const amount = (await freshPriceTable())[item][code];
  const row = await db.regionPrice.findUnique({ where: { item_region: { item, region: code } } });
  if (row?.providerRef && row.providerRefAmount === amount) return row.providerRef;

  const envKey = `STRIPE_PRICE_${item.toUpperCase()}_${r.currency}`;
  const legacyKey = LEGACY_ENV[`${item}:${r.currency}`];
  let ref = process.env[envKey] || (legacyKey && amount === DEFAULT_PRICES[item][code] ? process.env[legacyKey] : undefined) || null;

  const provider = providerFor(r.currency);
  if (!ref && provider.configured() && provider.ensureRecurringPrice) {
    const name = PRICE_ITEMS.find((p) => p.item === item)?.name ?? item;
    ref = await provider.ensureRecurringPrice({ item, name: `TraceTots ${name}`, amount, currency: r.currency, interval, taxInclusive: r.taxIncluded });
  }
  if (ref) {
    await db.regionPrice.upsert({
      where: { item_region: { item, region: code } },
      update: { providerRef: ref, providerRefAmount: amount },
      create: { item, region: code, amount, providerRef: ref, providerRefAmount: amount },
    });
  }
  return ref;
}

export const planName = (code: PlanCode) => PLAN_COPY[code].name;
