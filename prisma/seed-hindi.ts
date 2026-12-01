/**
 * Hindi data for the seed: the Hindi starter pack (swar + vyanjan + matra in one PDF).
 * The pack is created UNPUBLISHED: publish it in Admin → Packs once its sheets have been
 * reviewed by a native Hindi speaker and published.
 *
 *   npm run db:seed            (runs this too)
 *   npm run generate:bulk -- --hindi --count=999   (make the Hindi sheets first)
 */
import { db } from "@/lib/db";

type Params = { variant: string };

async function sheets(section: string, keep: (p: Params) => boolean) {
  const rows = await db.worksheet.findMany({
    where: { section: { slug: section }, language: "hi" },
    select: { id: true, generationParams: true },
    orderBy: { createdAt: "asc" },
  });
  return rows.filter((r) => keep(r.generationParams as unknown as Params)).map((r) => r.id);
}

export async function seedHindi() {
  console.log("Hindi starter pack…");
  const ids = [
    ...(await sheets("hindi-swar", (p) => p.variant.endsWith(":trace"))),
    ...(await sheets("hindi-vyanjan", (p) => p.variant.endsWith(":trace"))),
    ...(await sheets("hindi-matra", (p) => p.variant.endsWith(":1"))),
  ];
  if (!ids.length) {
    console.log("  No Hindi sheets yet: run `npm run generate:bulk -- --hindi --count=999` first.");
    return;
  }
  const data = {
    title: "Hindi starter pack (हिंदी स्टार्टर पैक)",
    description: "Every swar and vyanjan to trace, plus one practice sheet for each matra: the whole Hindi varnamala in one PDF. For Nursery, LKG and UKG.",
    priceTier: "medium",
    language: "hi",
    script: "devanagari",
  };
  const existing = await db.pack.findUnique({ where: { slug: "hindi-starter-pack" } });
  const pack = existing
    ? await db.pack.update({ where: { id: existing.id }, data }) // keeps its published flag
    : await db.pack.create({ data: { slug: "hindi-starter-pack", ...data, published: false, sortOrder: 10 } });
  await db.packItem.deleteMany({ where: { packId: pack.id } });
  await db.packItem.createMany({ data: ids.map((worksheetId, position) => ({ packId: pack.id, worksheetId, position })) });
  console.log(`  ${pack.title}: ${ids.length} sheets (${pack.published ? "published" : "not published yet"})`);
}
