/**
 * Billing data: plans (from src/config/pricing.ts), premium flags, packs, example
 * affiliate products, and child profiles from the old "child age group" setting.
 * Called by prisma/seed.ts; safe to re-run.
 */
import { db } from "@/lib/db";
import { findPlan } from "@/lib/billing/plans";
import { CURRENCIES } from "@/config/regions";
import { comboHash } from "@/lib/generators/common";
import { generatorFor } from "@/lib/generators";
import { isPremiumSheet } from "@/lib/generators/premium";
import { createJobForInputs, processNextBatch } from "@/lib/generation/runner";
import type { GenerateInput } from "@/lib/generators/types";


async function runAll(jobId: string) {
  for (;;) {
    const { job } = await processNextBatch(jobId);
    if (!job || job.status === "DONE" || job.status === "FAILED") return job;
  }
}

/** Slugs of generated sheets matching section + variant test, in a stable order. */
async function sheetsWhere(section: string, test: (p: GenerateInput) => boolean, limit: number) {
  const rows = await db.worksheet.findMany({
    where: { section: { slug: section }, status: "PUBLISHED" },
    select: { id: true, generationParams: true },
    orderBy: { slug: "asc" },
  });
  return rows.filter((r) => r.generationParams && test(r.generationParams as unknown as GenerateInput)).slice(0, limit).map((r) => r.id);
}

export async function seedBilling(adminId: string | null) {
  console.log("Plans (regional prices from src/config/prices.ts + Admin → Plans & prices)…");
  for (const currency of CURRENCIES) {
    await findPlan("PREMIUM", "month", currency);
    await findPlan("PREMIUM", "year", currency);
    await findPlan("SCHOOL", "year", currency);
  }

  console.log("Premium flags (about 1 in 5 generated sheets)…");
  const generated = await db.worksheet.findMany({ where: { generationHash: { not: null }, section: { isNot: null } }, select: { id: true, generationParams: true, generationHash: true, section: { select: { slug: true } } } });
  const premiumIds: string[] = [];
  for (const w of generated) {
    const p = w.generationParams as unknown as GenerateInput;
    if (p && w.section && isPremiumSheet(w.section.slug, p, w.generationHash!)) premiumIds.push(w.id);
  }
  await db.worksheet.updateMany({ where: { id: { notIn: premiumIds } }, data: { isPremium: false } });
  await db.worksheet.updateMany({ where: { id: { in: premiumIds } }, data: { isPremium: true } });

  console.log("Numbers 21–50 for the Numbers pack…");
  const numbers = generatorFor("numbers")!;
  const inputs = numbers.combos().filter((c) => Number(c.variant.split(":")[0]) > 20 && c.variant.endsWith(":trace-write"));
  const job = await createJobForInputs("numbers", inputs, true, adminId);
  await runAll(job.id);
  // The 21–50 sheets are premium (owned through the pack or Premium).
  await db.worksheet.updateMany({ where: { generationHash: { in: inputs.map((i) => comboHash("numbers", i)) } }, data: { isPremium: true } });

  console.log("Packs…");
  const packs = [
    {
      slug: "30-day-kg-writing-practice",
      title: "30-day KG writing practice",
      description: "One sheet a day for a month: warm-up lines, then every small letter from a to z with lines to write on their own. For ages 5–6.",
      priceTier: "medium",
      ids: [
        ...(await sheetsWhere("pre-writing", (p) => p.difficulty === "HARD", 4)),
        ...(await sheetsWhere("small-letters", (p) => p.variant.endsWith(":trace-write"), 26)),
      ],
    },
    {
      slug: "numbers-1-to-50",
      title: "Numbers 1–50",
      description: "Trace and write every number from 1 to 50, with ten-frames and rows of ten to count. Includes 30 sheets you won’t find in the free library.",
      priceTier: "large",
      ids: [
        ...(await sheetsWhere("numbers", (p) => Number(p.variant.split(":")[0]) <= 20 && p.variant.endsWith(":trace-write"), 20)),
        ...(await db.worksheet.findMany({ where: { generationHash: { in: inputs.map((i) => comboHash("numbers", i)) } }, select: { id: true }, orderBy: { title: "asc" } })).map((w) => w.id),
      ],
    },
    {
      slug: "summer-holiday-pack",
      title: "Summer holiday pack",
      description: "24 happy sheets for long summer days: sunny colouring pages, easy mazes, dot-to-dots and picture patterns.",
      priceTier: "small",
      ids: [
        ...(await sheetsWhere("colouring-pages", (p) => ["nature", "fruits"].includes(p.theme), 8)),
        ...(await sheetsWhere("mazes", (p) => p.difficulty === "EASY", 6)),
        ...(await sheetsWhere("dot-to-dot", (p) => p.variant.endsWith(":10"), 5)),
        ...(await sheetsWhere("patterns", (p) => p.difficulty === "EASY", 5)),
      ],
    },
  ];
  for (const [i, p] of packs.entries()) {
    const pack = await db.pack.upsert({
      where: { slug: p.slug },
      update: { title: p.title, description: p.description, priceTier: p.priceTier, published: true, sortOrder: i },
      create: { slug: p.slug, title: p.title, description: p.description, priceTier: p.priceTier, published: true, sortOrder: i },
    });
    await db.packItem.deleteMany({ where: { packId: pack.id } });
    await db.packItem.createMany({ data: p.ids.map((worksheetId, position) => ({ packId: pack.id, worksheetId, position })) });
    console.log(`  ${p.title}: ${p.ids.length} sheets`);
  }

  console.log("Example supplies (replace the links in Admin → Supplies)…");
  if (!(await db.affiliateProduct.count())) {
    await db.affiliateProduct.createMany({
      data: [
        { name: "Jumbo triangular pencils", category: "tracing", note: "Thick, three-sided pencils are easier for small hands to grip.", url: "https://example.com/replace-with-your-affiliate-link/jumbo-pencils", sortOrder: 1 },
        { name: "Pencil grips", category: "tracing", note: "Soft grips that guide fingers into a comfy tripod hold.", url: "https://example.com/replace-with-your-affiliate-link/pencil-grips", sortOrder: 2 },
        { name: "Chunky wax crayons", category: "drawing", note: "Big crayons that don’t snap, good for first colouring.", url: "https://example.com/replace-with-your-affiliate-link/chunky-crayons", sortOrder: 1 },
        { name: "Washable felt-tip pens", category: "drawing", note: "Bright colours that wash off hands and clothes.", url: "https://example.com/replace-with-your-affiliate-link/washable-pens", sortOrder: 2 },
        { name: "Counting bears", category: "counting", note: "Little bears to count, sort and match while doing sheets.", url: "https://example.com/replace-with-your-affiliate-link/counting-bears", sortOrder: 1 },
        { name: "Clear sheet protectors", category: "general", note: "Slip a sheet in and use a dry-wipe pen to trace again and again.", url: "https://example.com/replace-with-your-affiliate-link/sheet-protectors", sortOrder: 1 },
      ],
    });
  }

  console.log("Child profiles from the old age-group setting…");
  const old = await db.user.findMany({ where: { childGradeId: { not: null }, children: { none: {} } }, select: { id: true, childGradeId: true } });
  for (const u of old) await db.childProfile.create({ data: { userId: u.id, gradeId: u.childGradeId! } });
}
