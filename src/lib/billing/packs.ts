import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

export async function getPacks() {
  "use cache";
  cacheLife("hours");
  cacheTag("packs");
  const packs = await db.pack.findMany({
    where: { published: true },
    orderBy: { sortOrder: "asc" },
    include: { items: { orderBy: { position: "asc" }, take: 3, include: { worksheet: { select: { id: true, previewWidth: true, previewHeight: true } } } }, _count: { select: { items: true } } },
  });
  return packs.map((p) => ({ id: p.id, slug: p.slug, title: p.title, description: p.description, priceTier: p.priceTier, count: p._count.items, samples: p.items.map((i) => i.worksheet) }));
}

export async function getPackBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("packs");
  const p = await db.pack.findFirst({
    where: { slug, published: true },
    include: { items: { orderBy: { position: "asc" }, include: { worksheet: { select: { id: true, slug: true, title: true, isPremium: true, status: true, previewWidth: true, previewHeight: true } } } } },
  });
  if (!p) return null;
  return { id: p.id, slug: p.slug, title: p.title, description: p.description, priceTier: p.priceTier, sheets: p.items.map((i) => i.worksheet).filter((w) => w.status === "PUBLISHED") };
}
