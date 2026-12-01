/**
 * Imports public/art/how-to-draw (files + manifest) into the Drawing table.
 * Creates missing drawings (unreviewed). --refresh also updates drawings that are not
 * reviewed yet from the files. Reviewed drawings are never overwritten.
 *   npm run drawings:seed [-- --refresh]
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { DRAW_DIR, readManifest } from "@/lib/drawings/data";
import { parseStepSvg } from "@/lib/drawings/parse";

async function main() {
  const refresh = process.argv.includes("--refresh");
  let created = 0, updated = 0, kept = 0;
  for (const m of readManifest()) {
    const svg = readFileSync(path.join(DRAW_DIR, m.file), "utf8");
    const r = parseStepSvg(svg);
    if (!r.ok) {
      console.log(`✗ ${m.name}: ${r.errors.join(" ")}`);
      continue;
    }
    if (m.steps.length !== r.drawing.steps.length) console.log(`! ${m.name}: ${m.steps.length} instructions for ${r.drawing.steps.length} steps`);
    const data = { theme: m.theme, svg, titleEnGB: m.title["en-GB"]!, titleEnUS: m.title["en-US"] ?? m.title["en-GB"]!, titleHi: m.title.hi!, difficulty: m.difficulty, ageGroups: m.ageGroups, shapes: m.shapes, instructions: m.steps, symmetric: m.symmetric, license: m.license, source: m.source };
    const existing = await db.drawing.findUnique({ where: { slug: m.name } });
    if (!existing) {
      await db.drawing.create({ data: { slug: m.name, ...data } });
      created++;
    } else if (refresh && !existing.reviewed) {
      await db.drawing.update({ where: { slug: m.name }, data });
      updated++;
    } else kept++;
  }
  console.log(`Drawings: ${created} created, ${updated} refreshed, ${kept} kept.`);
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
