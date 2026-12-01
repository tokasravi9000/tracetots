/**
 * Re-renders the PDFs and previews of generated sheets in place (same storage keys,
 * same slugs and ids) and refreshes title, subtitle and description. Use after changing
 * how sheets are drawn or editing the content data (e.g. a Hindi word list).
 *
 *   npm run sheets:rebuild                 # every generated sheet
 *   npm run sheets:rebuild -- --section=mazes
 *
 * Uploaded sheets (source MANUAL) are never touched.
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { rebuildSelect, rebuildSheet } from "@/lib/generation/rebuild";

const section = process.argv.find((a) => a.startsWith("--section="))?.split("=")[1];

async function main() {
  const sheets = await db.worksheet.findMany({
    where: { source: "TEMPLATE", generationParams: { not: undefined }, ...(section ? { section: { slug: section } } : {}) },
    select: rebuildSelect,
    orderBy: { createdAt: "asc" },
  });
  console.log(`Rebuilding ${sheets.length} sheets…`);
  let done = 0, failed = 0;
  const t0 = Date.now();
  for (const w of sheets) {
    try {
      await rebuildSheet(w);
      done++;
    } catch (e) {
      failed++;
      console.log(`  ✗ ${w.slug}: ${(e as Error).message}`);
    }
    if ((done + failed) % 100 === 0) console.log(`  ${done + failed}/${sheets.length}`);
  }
  console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${done} rebuilt, ${failed} failed.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
