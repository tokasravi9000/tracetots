import { flattenPath, bounds, type Pt } from "@/lib/sheets/geometry";
import type { StepDrawing } from "./parse";

/**
 * Rule checks for a step drawing (no AI): each step adds visible new lines, the last
 * panel equals the full drawing, nothing is cut off, lines are not too fine, and there is
 * one instruction per step with words that fit the picture. Client-safe.
 */
export type DrawingIssue = { step?: number; problem: string };

const SHAPE_WORDS = ["circle", "oval", "square", "triangle", "rectangle", "line", "curve", "dot", "diamond", "star", "heart", "half circle", "dome", "spiral", "cloud", "bump", "v", "cross", "shape", "teardrop"];

export function checkDrawing(d: StepDrawing, instructions: string[], opts: { strokeWidth?: number } = {}): DrawingIssue[] {
  const issues: DrawingIssue[] = [];
  const [vx, vy, vw, vh] = d.viewBox;
  const seen = new Set<string>();
  d.steps.forEach((parts, i) => {
    const step = i + 1;
    const fresh = parts.filter((p) => !seen.has(p.d.trim()));
    if (!fresh.length) issues.push({ step, problem: "adds no new lines (everything was already drawn)" });
    for (const p of parts) seen.add(p.d.trim());
    const pts: Pt[] = parts.flatMap((p) => flattenPath(p.d).flatMap((l) => l.points));
    if (pts.length) {
      const b = bounds(pts);
      if (b.maxX - b.minX < vw * 0.02 && b.maxY - b.minY < vh * 0.02 && parts.every((p) => p.kind !== "detail")) issues.push({ step, problem: "new lines are too small to see" });
      const pad = 2;
      if (b.minX < vx - pad || b.minY < vy - pad || b.maxX > vx + vw + pad || b.maxY > vy + vh + pad) issues.push({ step, problem: "goes outside the drawing area (would be cut off)" });
    }
  });
  if (d.steps.length < 3 || d.steps.length > 8) issues.push({ problem: `has ${d.steps.length} steps (3 to 8 allowed)` });
  if (instructions.length !== d.steps.length) issues.push({ problem: `${instructions.length} instructions for ${d.steps.length} steps` });
  instructions.forEach((t, i) => {
    if (!t.trim()) issues.push({ step: i + 1, problem: "instruction is empty" });
    else if (t.split(/\s+/).length > 14) issues.push({ step: i + 1, problem: "instruction is long for a young child (keep it under 14 words)" });
  });
  // The first step should name a shape a child knows ("Draw a big circle…").
  if (instructions[0] && !SHAPE_WORDS.some((w) => instructions[0]!.toLowerCase().includes(w))) issues.push({ step: 1, problem: "first instruction doesn't name a simple shape" });
  if (opts.strokeWidth !== undefined && opts.strokeWidth < Math.max(vw, vh) * 0.02) issues.push({ problem: `lines are thin (stroke-width ${opts.strokeWidth}); use at least ${(Math.max(vw, vh) * 0.02).toFixed(1)}` });
  return issues;
}

/** stroke-width on the root <svg> (or first shape), for the thickness check. */
export function svgStrokeWidth(svg: string): number | undefined {
  const m = /stroke-width\s*=\s*["']([\d.]+)/i.exec(svg);
  return m ? Number(m[1]) : undefined;
}
