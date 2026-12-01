import "server-only";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseSvg, type ArtPart } from "./parse";

/**
 * The picture library: every SVG in public/art/<theme>/ is picked up automatically.
 * Licence/source info comes from public/art/manifest.json (run `npm run art:check`).
 */

export const ART_DIR = path.join(process.cwd(), "public/art");
export const THEMES = ["animals", "fruits", "vegetables", "vehicles", "nature", "home", "school", "festivals"] as const;
export type Theme = (typeof THEMES)[number];

export type Art = {
  id: string; // "fruits/apple"
  name: string;
  theme: string;
  word: string;
  plural: string;
  license: string;
  source: string;
  inManifest: boolean;
  svg: string;
  viewBox: [number, number, number, number];
  parts: ArtPart[];
  vector: boolean;
  /** Distinct colours available for colour-by-number. */
  colors: string[];
};

type ManifestItem = { file: string; name?: string; word?: string; plural?: string; license?: string; source?: string };

function plural(word: string) {
  if (/(s|sh|ch|x|z|o)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

let cache: { stamp: string; items: Art[] } | null = null;

function dirStamp() {
  // Re-scan when files are added, removed or changed (cheap: a few hundred stats).
  const parts: string[] = [];
  for (const theme of readdirSync(ART_DIR)) {
    const dir = path.join(ART_DIR, theme);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir))
      if (f.endsWith(".svg")) parts.push(`${theme}/${f}:${statSync(path.join(dir, f)).mtimeMs}`);
  }
  const manifest = path.join(ART_DIR, "manifest.json");
  if (existsSync(manifest)) parts.push(`m:${statSync(manifest).mtimeMs}`);
  return parts.join("|");
}

export function loadArt(): Art[] {
  const stamp = dirStamp();
  if (cache?.stamp === stamp) return cache.items;

  const manifestPath = path.join(ART_DIR, "manifest.json");
  const manifest: ManifestItem[] = existsSync(manifestPath)
    ? (JSON.parse(readFileSync(manifestPath, "utf8")).items ?? [])
    : [];
  const byFile = new Map(manifest.map((m) => [m.file, m]));

  const items: Art[] = [];
  for (const theme of readdirSync(ART_DIR).sort()) {
    const dir = path.join(ART_DIR, theme);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".svg"))
      .sort()) {
      const rel = `${theme}/${file}`;
      const name = file.replace(/\.svg$/, "");
      const meta = byFile.get(rel);
      const svg = readFileSync(path.join(dir, file), "utf8");
      const parsed = parseSvg(svg);
      const word = meta?.word ?? name.replace(/[-_]+/g, " ");
      items.push({
        id: `${theme}/${name}`,
        name,
        theme,
        word,
        plural: meta?.plural ?? plural(word),
        license: meta?.license ?? "UNKNOWN: add to manifest.json",
        source: meta?.source ?? "UNKNOWN: add to manifest.json",
        inManifest: Boolean(meta),
        svg,
        ...parsed,
        colors: [
          ...new Set(
            parsed.parts.filter((p) => p.kind === "region" && p.color && p.color !== "white").map((p) => p.color!),
          ),
        ],
      });
    }
  }
  cache = { stamp, items };
  return items;
}

export const artByTheme = (theme: string) => loadArt().filter((a) => a.theme === theme);
export const artById = (id: string) => loadArt().find((a) => a.id === id);
/** Vector pictures (usable for tracing, counting, dot-to-dot...). */
export const vectorArt = () => loadArt().filter((a) => a.vector);
