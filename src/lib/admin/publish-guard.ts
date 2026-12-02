import "server-only";
import { db } from "@/lib/db";
import { HINDI_LISTS, loadHindiData, type HindiListKey } from "@/lib/hindi/data";

type SheetForGuard = { generationParams: unknown; section: { slug: string } | null };

/**
 * Reasons a sheet may not be published yet (one shared check for single and bulk approve):
 * - Hindi sheets: every word list they use must be reviewed by a native speaker.
 * - How to Draw sheets: their drawing must be reviewed (Admin → Drawings).
 * Loads the review state once, so checking hundreds of sheets is cheap.
 */
export type Block = { kind: "hindi"; lists: string[] } | { kind: "drawing"; slug: string };

export const blockText = (b: Block) =>
  b.kind === "hindi"
    ? `Hindi list not reviewed yet: ${b.lists.join(", ")} (Admin → Hindi → Content data)`
    : `Drawing “${b.slug}” not reviewed yet (Admin → Drawings; reviewing it publishes its sheets)`;

/** Many blocked sheets → a few readable lines (one per Hindi list set, one line for all drawings). */
export function summariseBlocks(blocks: Block[]): { reason: string; count: number }[] {
  const out = new Map<string, number>();
  const drawings = new Map<string, number>();
  for (const b of blocks) {
    if (b.kind === "drawing") drawings.set(b.slug, (drawings.get(b.slug) ?? 0) + 1);
    else out.set(blockText(b), (out.get(blockText(b)) ?? 0) + 1);
  }
  const list = [...out].map(([reason, count]) => ({ reason, count }));
  if (drawings.size) {
    const names = [...drawings.keys()];
    const shown = names.slice(0, 6).join(", ") + (names.length > 6 ? ` and ${names.length - 6} more` : "");
    list.push({
      reason: `How to Draw sheets wait for their drawing to be reviewed in Admin → Drawings (reviewing a drawing publishes its sheets). ${names.length} drawing${names.length === 1 ? "" : "s"}: ${shown}`,
      count: [...drawings.values()].reduce((n, c) => n + c, 0),
    });
  }
  return list;
}

export async function publishGuard() {
  const [hindi, drawings] = await Promise.all([loadHindiData(true), db.drawing.findMany({ select: { slug: true, reviewed: true } })]);
  const drawingReviewed = new Map(drawings.map((d) => [d.slug, d.reviewed]));
  return (sheet: SheetForGuard): Block | null => {
    const p = (sheet.generationParams ?? {}) as { reviewLists?: string[]; theme?: string };
    const lists = (p.reviewLists ?? []).filter((k) => k in HINDI_LISTS && !hindi[k as HindiListKey].reviewed).map((k) => HINDI_LISTS[k as HindiListKey].label);
    if (lists.length) return { kind: "hindi", lists };
    if (sheet.section?.slug === "how-to-draw" && p.theme && !drawingReviewed.get(p.theme)) return { kind: "drawing", slug: p.theme };
    return null;
  };
}
