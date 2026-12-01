import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { PriceItem } from "@/config/prices";
import { REGIONS, type RegionCode } from "@/config/regions";
import { mergePrices, packItem, planItem, type PriceTable } from "./price-table";

export * from "./price-table";

/** All regional prices (defaults + admin overrides). Refreshed by updateTag("prices"). */
export async function getPriceTable(): Promise<PriceTable> {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return mergePrices(await db.regionPrice.findMany({ select: { item: true, region: true, amount: true } }));
}

export async function priceFor(item: PriceItem, code: RegionCode) {
  const t = await getPriceTable();
  return { amount: t[item][code], currency: REGIONS[code].currency };
}

export const planPriceFor = (plan: "PREMIUM" | "SCHOOL", interval: "month" | "year", code: RegionCode) => {
  const item = planItem(plan, interval);
  return item ? priceFor(item, code) : null;
};

export const packPriceFor = (tier: string, code: RegionCode) => priceFor(packItem(tier), code);
