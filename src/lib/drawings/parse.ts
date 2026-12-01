/**
 * Step drawing SVG format (see docs: "Step drawing SVG format").
 *   <svg viewBox="…"> <g id="step-1">…</g> <g id="step-2">…</g> … [<g id="details">] [<g id="color-reference">] </svg>
 * Shapes: path, circle, ellipse, rect, line, polyline, polygon. No transforms, text or images.
 * data-color="red" on a shape gives the colour reference. Client-safe.
 */
import { parseSvg, type ArtPart } from "@/lib/art/parse";

export type StepDrawing = {
  viewBox: [number, number, number, number];
  /** Parts per step, in step order. */
  steps: ArtPart[][];
  /** Optional extra details drawn with the last step. */
  details: ArtPart[];
};
export type ParseResult = { ok: true; drawing: StepDrawing; stepIds: number[] } | { ok: false; errors: string[] };

const GROUP = /<g\b[^>]*\bid\s*=\s*["'](step-(\d+)|details|color-reference)["'][^>]*>([\s\S]*?)<\/g>/gi;
export const MIN_STEPS = 3;
export const MAX_STEPS = 8;

export function parseStepSvg(svg: string): ParseResult {
  const errors: string[] = [];
  if (!/<svg\b/i.test(svg)) return { ok: false, errors: ["This is not an SVG file."] };
  if (/\btransform\s*=/.test(svg)) errors.push("The SVG uses transforms. Please flatten them (in Inkscape: Path → Object to Path, then save as Plain SVG).");
  if (/<(text|image|use|foreignObject)\b/i.test(svg)) errors.push("Text, images and <use> are not allowed: draw everything as shapes.");
  const root = /<svg[^>]*>/i.exec(svg)![0];
  const vb = /viewBox\s*=\s*["']([^"']+)["']/i.exec(root)?.[1]?.split(/[\s,]+/).map(Number);
  if (!vb || vb.length !== 4 || !vb.every(Number.isFinite)) errors.push("The SVG needs a viewBox, e.g. viewBox=\"0 0 200 200\".");
  const groups = [...svg.matchAll(GROUP)];
  const steps = groups.filter((g) => g[2]).map((g) => ({ n: Number(g[2]), inner: g[3]! }));
  if (!steps.length) errors.push('No step layers found. Put each step in its own group: <g id="step-1">, <g id="step-2">, …');
  if (groups.some((g) => /<g\b/i.test(g[3]!))) errors.push("Step layers can't contain other groups: ungroup the shapes inside each step.");
  if (steps.length && steps.length < MIN_STEPS) errors.push(`A drawing needs at least ${MIN_STEPS} steps (found ${steps.length}).`);
  if (steps.length > MAX_STEPS) errors.push(`A drawing can have at most ${MAX_STEPS} steps (found ${steps.length}), so it fits on one page.`);
  const ns = steps.map((s) => s.n).sort((a, b) => a - b);
  if (new Set(ns).size !== ns.length) errors.push("Two layers have the same step number.");
  if (errors.length) return { ok: false, errors };

  const viewBox = vb as [number, number, number, number];
  const wrap = (inner: string) => parseSvg(`<svg viewBox="${viewBox.join(" ")}">${inner}</svg>`).parts;
  const ordered = [...steps].sort((a, b) => a.n - b.n);
  const parsed = ordered.map((s) => wrap(s.inner));
  parsed.forEach((p, i) => {
    if (!p.length) errors.push(`Step ${ordered[i]!.n} has no shapes in it.`);
  });
  if (errors.length) return { ok: false, errors };
  const details = groups.filter((g) => g[1] === "details").flatMap((g) => wrap(g[3]!));
  return { ok: true, drawing: { viewBox, steps: parsed, details }, stepIds: ordered.map((s) => s.n) };
}

/** Rewrites the SVG with its step layers in a new order, renumbered step-1…step-N. */
export function reorderSteps(svg: string, order: number[]): string {
  const groups = [...svg.matchAll(GROUP)].filter((g) => g[2]);
  const byN = new Map(groups.map((g) => [Number(g[2]), g[3]!]));
  if (order.length !== byN.size || order.some((n) => !byN.has(n))) throw new Error("The new order must list every step once.");
  const start = svg.search(/<g\b[^>]*\bid\s*=\s*["']step-/i);
  let rest = svg;
  for (const g of groups) rest = rest.replace(g[0], "");
  const steps = order.map((n, i) => `<g id="step-${i + 1}">${byN.get(n)}</g>`).join("\n  ");
  return rest.slice(0, start) + steps + rest.slice(start);
}
