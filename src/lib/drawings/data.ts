import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import type { Difficulty } from "@/lib/generators/types";
import { parseStepSvg, type StepDrawing } from "./parse";

/**
 * Step drawings. The database (Admin → Drawings) is the live copy; the files in
 * public/art/how-to-draw are the defaults that `npm run drawings:seed` imports.
 * Without database rows (tests, first setup) the files are used, all unreviewed.
 */
export const DRAW_DIR = path.join(process.cwd(), "public/art/how-to-draw");
export const DRAW_THEMES = ["animals", "nature", "things", "seasonal"] as const;

export type DrawingData = StepDrawing & {
  slug: string;
  theme: string;
  title: { gb: string; us: string; hi: string };
  difficulty: Difficulty;
  ageGroups: string[];
  shapes: string[];
  instructions: string[];
  symmetric: boolean;
  license: string;
  source: string;
  reviewed: boolean;
  svg: string;
};

type ManifestItem = { name: string; file: string; title: Record<string, string>; theme: string; difficulty: Difficulty; ageGroups: string[]; shapes: string[]; symmetric: boolean; steps: string[]; license: string; source: string; reviewed: boolean };

export function readManifest(): ManifestItem[] {
  const p = path.join(DRAW_DIR, "manifest.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).items : [];
}

/** Drawings straight from the files (defaults). */
export function drawingsFromFiles(): DrawingData[] {
  return readManifest().flatMap((m) => {
    const svg = readFileSync(path.join(DRAW_DIR, m.file), "utf8");
    const r = parseStepSvg(svg);
    if (!r.ok) return [];
    return [{ ...r.drawing, slug: m.name, theme: m.theme, title: { gb: m.title["en-GB"]!, us: m.title["en-US"] ?? m.title["en-GB"]!, hi: m.title.hi! }, difficulty: m.difficulty, ageGroups: m.ageGroups, shapes: m.shapes, instructions: m.steps, symmetric: m.symmetric, license: m.license, source: m.source, reviewed: false, svg }];
  });
}

let snapshot: DrawingData[] | null = null;
let loadedAt = 0;

/** Loads drawings from the database (cached 20 s), falling back to the files. */
export async function loadDrawings(fresh = false): Promise<DrawingData[]> {
  if (snapshot && !fresh && Date.now() - loadedAt < 20_000) return snapshot;
  let rows: Awaited<ReturnType<typeof db.drawing.findMany>> = [];
  try {
    rows = await db.drawing.findMany({ orderBy: [{ theme: "asc" }, { slug: "asc" }] });
  } catch {
    rows = [];
  }
  snapshot = rows.length
    ? rows.flatMap((r) => {
        const p = parseStepSvg(r.svg);
        if (!p.ok) return [];
        return [{ ...p.drawing, slug: r.slug, theme: r.theme, title: { gb: r.titleEnGB, us: r.titleEnUS, hi: r.titleHi }, difficulty: r.difficulty, ageGroups: r.ageGroups, shapes: r.shapes, instructions: r.instructions, symmetric: r.symmetric, license: r.license, source: r.source, reviewed: r.reviewed, svg: r.svg }];
      })
    : drawingsFromFiles();
  loadedAt = Date.now();
  return snapshot;
}

/** Synchronous access after loadDrawings() (generator combos/spec are synchronous). */
export function drawings(): DrawingData[] {
  if (!snapshot) snapshot = drawingsFromFiles();
  return snapshot;
}
export const drawingBySlug = (slug: string) => drawings().find((d) => d.slug === slug);

/** "a bird", "an owl". */
export const withArticle = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
