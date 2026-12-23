/**
 * Checks the picture library: every SVG in public/art/<theme>/ should be in manifest.json
 * with a licence and source. Adds stub entries for new files (fill in licence + source!).
 *   npm run art:check
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadArt, ART_DIR } from "@/lib/art/library";

const manifestPath = path.join(ART_DIR, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const art = loadArt({ seasonal: true });
const missing = art.filter((a) => !a.inManifest);
const files = new Set(art.map((a) => `${a.theme}/${a.name}.svg`));
const orphans = manifest.items.filter((m: { file: string }) => !files.has(m.file));

for (const a of missing) {
  manifest.items.push({
    file: `${a.theme}/${a.name}.svg`,
    name: a.name,
    theme: a.theme,
    word: a.word,
    plural: a.plural,
    license: "TODO",
    source: "TODO",
    added: new Date().toISOString().slice(0, 10),
  });
}
if (missing.length) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

console.log(
  `${art.length} pictures in ${new Set(art.map((a) => a.theme)).size} themes. Vector: ${art.filter((a) => a.vector).length}, raster-only: ${art.filter((a) => !a.vector).length}.`,
);
if (missing.length)
  console.log(
    `Added ${missing.length} new file(s) to manifest.json. Fill in "license" and "source":\n  ` +
      missing.map((a) => a.id).join("\n  "),
  );
if (orphans.length)
  console.log(`Manifest entries without a file:\n  ` + orphans.map((o: { file: string }) => o.file).join("\n  "));
const todo = manifest.items.filter((m: { license?: string }) => !m.license || m.license === "TODO");
if (todo.length) console.log(`⚠ ${todo.length} picture(s) still need a licence/source.`);
else console.log("✓ Every picture has a licence and source.");
