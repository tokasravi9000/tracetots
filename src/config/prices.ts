/**
 * Regional prices (placeholders): clean local prices per region, NOT exchange-rate
 * conversions. These are the defaults; admins override them in Admin → Plans & prices
 * (RegionPrice rows). Amounts are in the smallest unit (pence, cents, paise).
 */
import type { RegionCode } from "./regions";

export type PriceItem = "premium_month" | "premium_year" | "school_year" | "pack_small" | "pack_medium" | "workbook" | "pack_large";

export const PRICE_ITEMS: { item: PriceItem; name: string; kind: "subscription" | "one-time" }[] = [
  { item: "premium_month", name: "Premium monthly", kind: "subscription" },
  { item: "premium_year", name: "Premium yearly", kind: "subscription" },
  { item: "school_year", name: "School yearly", kind: "subscription" },
  { item: "pack_small", name: "Small pack", kind: "one-time" },
  { item: "pack_medium", name: "Medium pack", kind: "one-time" },
  { item: "workbook", name: "Workbook", kind: "one-time" },
  { item: "pack_large", name: "Big bundle", kind: "one-time" },
];

export const DEFAULT_PRICES: Record<PriceItem, Record<RegionCode, number>> = {
  premium_month: { uk: 399, us: 499, eu: 449, in: 14900 },
  premium_year: { uk: 3900, us: 4900, eu: 4400, in: 149000 },
  school_year: { uk: 17900, us: 21900, eu: 19900, in: 999900 },
  pack_small: { uk: 249, us: 299, eu: 279, in: 9900 },
  // Not in the price brief: between a small pack and a big bundle (India keeps ₹199).
  pack_medium: { uk: 349, us: 399, eu: 379, in: 19900 },
  workbook: { uk: 399, us: 499, eu: 449, in: 14900 },
  pack_large: { uk: 699, us: 799, eu: 749, in: 29900 },
};

/** Pack.priceTier → price item. */
export const PACK_TIER_ITEM: Record<string, PriceItem> = {
  small: "pack_small",
  medium: "pack_medium",
  workbook: "workbook",
  large: "pack_large",
};
export const PACK_TIER_NAMES: Record<string, string> = { small: "Small pack", medium: "Medium pack", workbook: "Workbook", large: "Big bundle" };

export const PLAN_ITEM = {
  PREMIUM: { month: "premium_month", year: "premium_year" },
  SCHOOL: { year: "school_year" },
} as const satisfies Record<string, Partial<Record<"month" | "year", PriceItem>>>;
