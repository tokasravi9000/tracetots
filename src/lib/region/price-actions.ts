"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { PRICE_ITEMS } from "@/config/prices";
import { REGIONS, REGION_CODES } from "@/config/regions";

/**
 * Admin → Plans & prices. Fields are named "<item>:<region>" with the price in normal
 * units ("3.99", "1490"). Only changes NEW checkouts: existing subscriptions keep their price.
 */
export async function saveRegionPricesAction(input: unknown): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return { ok: false, message: "Admins only." };
  if (!input || typeof input !== "object") return { ok: false, message: "Nothing to save." };
  const values = input as Record<string, unknown>;
  const rows: { item: string; region: string; amount: number }[] = [];
  for (const { item, name } of PRICE_ITEMS) {
    for (const region of REGION_CODES) {
      const raw = String(values[`${item}:${region}`] ?? "").replace(/[^\d.]/g, "");
      const n = Number(raw);
      if (!raw || !Number.isFinite(n) || n <= 0 || n > 1_000_000) {
        return { ok: false, message: `${name} (${REGIONS[region].short}): enter a price above 0.` };
      }
      rows.push({ item, region, amount: Math.round(n * 100) });
    }
  }
  await db.$transaction(
    rows.map((r) =>
      db.regionPrice.upsert({
        where: { item_region: { item: r.item, region: r.region } },
        update: { amount: r.amount },
        create: r,
      }),
    ),
  );
  updateTag("prices");
  return { ok: true, message: "Prices saved. New checkouts use them now; existing subscriptions keep their price." };
}
