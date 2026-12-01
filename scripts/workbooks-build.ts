/**
 * Builds the workbooks (src/lib/workbooks/definitions.ts) and saves each one as a premium
 * multi-page sheet inside a "workbook" pack. Safe to re-run: files are replaced in place.
 *
 *   npm run workbooks:build                 # all workbooks
 *   npm run workbooks:build -- --only=scissor-skills-workbook
 *   npm run workbooks:build -- --preview=/tmp/wb   # A4 PDFs to a folder only (nothing saved, unreviewed allowed)
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { WORKBOOKS } from "@/lib/workbooks/definitions";
import { saveWorkbook } from "@/lib/workbooks/save";
import { buildWorkbook } from "@/lib/workbooks/build";
import { renderPdf } from "@/lib/sheets/render-pdf";
import { writeFileSync } from "node:fs";

async function main() {
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
  const admin = await db.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
  for (const w of WORKBOOKS.filter((x) => !only || x.slug === only)) {
    const t = Date.now();
    const previewDir = process.argv.find((a) => a.startsWith("--preview="))?.slice(10);
    if (previewDir) {
      const pages = await buildWorkbook(w, "A4", { allowUnreviewed: true });
      writeFileSync(`${previewDir}/${w.slug}.pdf`, await renderPdf(pages, { title: w.title }));
      console.log(`  preview ${w.slug}: ${pages.length} pages`);
      continue;
    }
    try {
      const r = await saveWorkbook(w, admin?.id ?? null);
      console.log(`✓ ${w.slug}: ${r.pages} pages, ${(r.bytes / 1024).toFixed(0)} KB (A4), ${((Date.now() - t) / 1000).toFixed(1)} s`);
    } catch (e) {
      console.log(`✗ ${w.slug}: skipped, ${(e as Error).message}`);
    }
  }
  console.log("Restart `npm run dev` (or wait for the cache) to see them on /workbooks.");
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
