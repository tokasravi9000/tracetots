import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { loadDrawings } from "./data";
import { FORMATS, FORMAT_KEYS, type DrawFormat } from "@/lib/generators/how-to-draw";
import { canDownloadImage } from "@/lib/worksheets/image-rules";

export type PublicDrawing = {
  slug: string;
  theme: string;
  title: { gb: string; us: string; hi: string };
  difficulty: "EASY" | "MEDIUM" | "HARD";
  ageGroups: string[];
  shapes: string[];
  instructions: string[];
  viewBox: [number, number, number, number];
  /** Per step: path data and whether it is a solid dot. Used by the step player. */
  steps: { d: string; dot: boolean }[][];
  sheets: { id: string; slug: string; format: DrawFormat; formatName: string; isPremium: boolean; previewWidth: number; previewHeight: number; imageDownload: boolean }[];
};

/** Reviewed drawings that have published sheets (what the public pages show). */
export async function getPublicDrawings(): Promise<PublicDrawing[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const [drawings, sheets] = await Promise.all([
    loadDrawings(true),
    db.worksheet.findMany({
      where: { status: "PUBLISHED", section: { slug: "how-to-draw" } },
      select: { id: true, slug: true, isPremium: true, previewWidth: true, previewHeight: true, generationParams: true, source: true, pageCount: true },
    }),
  ]);
  return drawings
    .filter((d) => d.reviewed)
    .map((d) => {
      const own = sheets
        .map((s) => ({ s, p: s.generationParams as { theme?: string; variant?: string } | null }))
        .filter(({ p }) => p?.theme === d.slug && FORMAT_KEYS.includes(p.variant as DrawFormat))
        .map(({ s, p }) => ({ id: s.id, slug: s.slug, format: p!.variant as DrawFormat, formatName: FORMATS[p!.variant as DrawFormat].name, isPremium: s.isPremium, previewWidth: s.previewWidth, previewHeight: s.previewHeight, imageDownload: canDownloadImage(s) }))
        .sort((a, b) => FORMAT_KEYS.indexOf(a.format) - FORMAT_KEYS.indexOf(b.format));
      return {
        slug: d.slug,
        theme: d.theme,
        title: d.title,
        difficulty: d.difficulty,
        ageGroups: d.ageGroups,
        shapes: d.shapes,
        instructions: d.instructions,
        viewBox: d.viewBox,
        steps: [...d.steps.map((s) => s.map((p) => ({ d: p.d, dot: p.kind === "detail" }))).slice(0, -1), [...d.steps.at(-1)!, ...d.details].map((p) => ({ d: p.d, dot: p.kind === "detail" }))],
        sheets: own,
      };
    })
    .filter((d) => d.sheets.length);
}

export const DIFFICULTY_NAME = { EASY: "Easy (3–4 steps)", MEDIUM: "Medium (5–6 steps)", HARD: "Harder (7–8 steps)" } as const;
export const THEME_NAME: Record<string, string> = { animals: "Animals", nature: "Nature", things: "Things", seasonal: "Seasonal" };
