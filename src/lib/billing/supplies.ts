import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

export async function getSupplies(category?: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("supplies");
  return db.affiliateProduct.findMany({
    where: { active: true, ...(category ? { category: { in: [category, "general"] } } : {}) },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
    select: { id: true, name: true, imageUrl: true, url: true, category: true, note: true },
  });
}
