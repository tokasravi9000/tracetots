import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { flattenPath, samplePolyline, polylineLength, bounds, type Pt } from "@/lib/sheets/geometry";
import { artTransform, drawArt } from "@/lib/art/draw";
import { COLOUR_HEX } from "../colouring";
import type { Art } from "@/lib/art/library";
import { text } from "../layout";

/**
 * Shared kit for the fine-motor skill sections: safe margins, thick cut lines, the
 * scissor icon, the safety note and simple shape paths. Points (1/72 in): 1 mm = 2.835 pt.
 */
export const MM = 72 / 25.4;
/** Every sheet keeps 12 mm clear at the edges (A4 and US Letter). */
export const SAFE = 12 * MM;
/** Cutting areas stay at least 15 mm from the page edge (+ a little for the icon). */
export const CUT_SAFE = 16 * MM;
/** Cut lines are at least 2 mm thick. */
export const CUT_WIDTH = 2.1 * MM;
export const CUT_INK = "#1D2939";
export const SAFETY_NOTE = "Use child-safe scissors with an adult watching.";
export const FOOT = (doc: SheetDoc) => doc.height - SAFE - 26;

/** A thick dashed cut line. Tagged by colour + dash so check() can find it. */
export function cutPath(doc: SheetDoc, d: string, width = CUT_WIDTH) {
  doc.items.push({ type: "path", d, x: 0, y: 0, scale: 1, stroke: CUT_INK, width, dash: [width * 2.4, width * 1.6] });
}

/** Safety note (and one-sided printing) at the bottom of every cutting sheet. */
export function safetyFooter(doc: SheetDoc) {
  const y = doc.height - SAFE - 6;
  scissors(doc, SAFE + 10, y - 4, 16, 0);
  text(doc, `${SAFETY_NOTE} Print one-sided.`, SAFE + 24, y, 11, { bold: true });
}

// ───────── Path helpers (absolute M/L/C/Z only, so they can be moved and rotated) ─────────

const f = (n: number) => n.toFixed(2);
export const circlePath = (cx: number, cy: number, r: number) => {
  const k = r * 0.5523;
  return `M${f(cx + r)} ${f(cy)} C${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} C${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} C${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} C${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} Z`;
};
export const ellipsePath = (cx: number, cy: number, rx: number, ry: number) => {
  const kx = rx * 0.5523,
    ky = ry * 0.5523;
  return `M${f(cx + rx)} ${f(cy)} C${f(cx + rx)} ${f(cy + ky)} ${f(cx + kx)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)} C${f(cx - kx)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ky)} ${f(cx - rx)} ${f(cy)} C${f(cx - rx)} ${f(cy - ky)} ${f(cx - kx)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)} C${f(cx + kx)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ky)} ${f(cx + rx)} ${f(cy)} Z`;
};
export const polyPath = (pts: Pt[], closed = true) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L")}${closed ? " Z" : ""}`;
export const roundRectPath = (x: number, y: number, w: number, h: number, r: number) => {
  const k = r * 0.4477;
  return `M${f(x + r)} ${f(y)} L${f(x + w - r)} ${f(y)} C${f(x + w - k)} ${f(y)} ${f(x + w)} ${f(y + k)} ${f(x + w)} ${f(y + r)} L${f(x + w)} ${f(y + h - r)} C${f(x + w)} ${f(y + h - k)} ${f(x + w - k)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)} L${f(x + r)} ${f(y + h)} C${f(x + k)} ${f(y + h)} ${f(x)} ${f(y + h - k)} ${f(x)} ${f(y + h - r)} L${f(x)} ${f(y + r)} C${f(x)} ${f(y + k)} ${f(x + k)} ${f(y)} ${f(x + r)} ${f(y)} Z`;
};

/** Moves/scales/rotates a path made of M, L, C, Q and Z (absolute). */
export function transformPath(d: string, map: (p: Pt) => Pt) {
  const tokens = d.match(/[MLCQZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let out = "";
  let nums: number[] = [];
  const flush = () => {
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const [x, y] = map([nums[i]!, nums[i + 1]!]);
      out += `${f(x)} ${f(y)} `;
    }
    nums = [];
  };
  for (const t of tokens) {
    if (/[A-Z]/i.test(t)) {
      flush();
      out += t.toUpperCase();
    } else nums.push(Number(t));
  }
  flush();
  return out.trim();
}

/** Places a path drawn in a 100 × 100 box into (x, y, size). */
export const place = (d: string, x: number, y: number, size: number) => transformPath(d, ([px, py]) => [x + (px / 100) * size, y + (py / 100) * size]);

// ───────── Simple shapes (100 × 100) ─────────

const star = (() => {
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 20 : 47;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([50 + r * Math.cos(a), 54 + r * Math.sin(a)]);
  }
  return polyPath(pts);
})();

export const SHAPE_PATHS = {
  circle: circlePath(50, 50, 45),
  square: polyPath([[8, 8], [92, 8], [92, 92], [8, 92]]),
  triangle: polyPath([[50, 6], [95, 90], [5, 90]]),
  star,
  heart: "M50 92 C20 70 4 52 6 32 C8 14 26 6 38 10 C44 12 48 17 50 22 C52 17 56 12 62 10 C74 6 92 14 94 32 C96 52 80 70 50 92 Z",
  oval: ellipsePath(50, 50, 30, 45),
  rectangle: polyPath([[4, 22], [96, 22], [96, 78], [4, 78]]),
  diamond: polyPath([[50, 4], [92, 50], [50, 96], [8, 50]]),
  hexagon: polyPath(Array.from({ length: 6 }, (_, i) => [50 + 46 * Math.cos((i * Math.PI) / 3), 50 + 46 * Math.sin((i * Math.PI) / 3)] as Pt)),
  moon: "M62 8 C36 12 20 32 20 52 C20 74 38 92 62 92 C44 84 34 70 34 52 C34 32 44 16 62 8 Z",
} as const;
export type SkillShape = keyof typeof SHAPE_PATHS;
export const SHAPE_NAMES = Object.keys(SHAPE_PATHS) as SkillShape[];

export function outlineShape(doc: SheetDoc, shape: SkillShape, x: number, y: number, size: number, opts: { width?: number; dash?: number[]; stroke?: string; fill?: string } = {}) {
  doc.items.push({ type: "path", d: place(SHAPE_PATHS[shape], x, y, size), x: 0, y: 0, scale: 1, stroke: opts.stroke ?? INK.outline, width: opts.width ?? 3, dash: opts.dash, fill: opts.fill });
}

// ───────── Scissor icon ─────────

/** A small open pair of scissors pointing along `angle` (radians), centred at (x, y). */
export function scissors(doc: SheetDoc, x: number, y: number, size: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const map = ([px, py]: Pt): Pt => {
    const u = ((px - 50) / 100) * size,
      v = ((py - 50) / 100) * size;
    return [x + u * c - v * s, y + u * s + v * c];
  };
  const d = [circlePath(18, 28, 13), circlePath(18, 72, 13), "M29 35 L96 60", "M29 65 L96 40"].map((p) => transformPath(p, map)).join(" ");
  doc.items.push({ type: "path", d, x: 0, y: 0, scale: 1, stroke: INK.text, width: Math.max(1.2, size * 0.07) });
}

/** Scissors at the start of a cut path, pointing the way to cut. */
export function scissorsAtStart(doc: SheetDoc, d: string, size = 22) {
  const line = flattenPath(d)[0];
  if (!line || line.points.length < 2) return;
  const [a, b] = [line.points[0]!, line.points[Math.min(3, line.points.length - 1)]!];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  scissors(doc, a[0] - Math.cos(ang) * size * 0.62, a[1] - Math.sin(ang) * size * 0.62, size, ang);
}

// ───────── Art helpers ─────────

/** The biggest closed outline of a library picture, in page coordinates (for dots, holes, cutting). */
export function artOutline(art: Art, x: number, y: number, size: number): Pt[] | null {
  const [vx, vy, vw, vh] = art.viewBox;
  const scale = size / Math.max(vw, vh);
  const ox = x + (size - vw * scale) / 2 - vx * scale;
  const oy = y + (size - vh * scale) / 2 - vy * scale;
  let best: Pt[] | null = null;
  let bestLen = 0;
  for (const part of art.parts) {
    if (part.kind !== "region") continue;
    for (const line of flattenPath(part.d)) {
      const len = polylineLength(line.points, true);
      if (len > bestLen) {
        bestLen = len;
        best = line.points.map(([px, py]) => [ox + px * scale, oy + py * scale] as Pt);
      }
    }
  }
  return best;
}

/** Every outline point of a picture in page coordinates (for hulls). */
export function artPoints(art: Art, x: number, y: number, size: number): Pt[] {
  const { scale, ox, oy } = artTransform(art, x, y, size);
  return art.parts.filter((p) => p.kind !== "detail").flatMap((p) => flattenPath(p.d).flatMap((l) => l.points.map(([px, py]) => [ox + px * scale, oy + py * scale] as Pt)));
}

/** Evenly spaced points along a closed outline. */
export function pointsAlong(points: Pt[], spacing: number, closed = true) {
  const n = Math.max(3, Math.round(polylineLength(points, closed) / spacing));
  return samplePolyline(points, n, closed);
}

/** Points along a path string (all subpaths), spaced `spacing` apart. */
export function pointsAlongPath(d: string, spacing: number) {
  return flattenPath(d).flatMap((l) => {
    const len = polylineLength(l.points, l.closed);
    if (len < spacing * 0.6) return [l.points[0]!];
    return pointsAlong(l.points, spacing, l.closed);
  });
}

export { bounds, drawArt, text, INK };

// ───────── Quality check for cutting sheets ─────────

/**
 * Problems on a cutting sheet: thin cut lines, cut lines in the 15 mm edge zone, or a
 * missing safety note. An empty list means the sheet passes.
 */
export function checkCuttingSheet(doc: SheetDoc): string[] {
  const issues: string[] = [];
  const cuts = doc.items.filter((i) => i.type === "path" && i.stroke === CUT_INK && i.dash);
  if (!cuts.length) issues.push("no cut lines");
  const edge = 15 * MM;
  for (const c of cuts) {
    if (c.type !== "path") continue;
    if ((c.width ?? 0) < 2 * MM - 0.01) issues.push(`cut line thinner than 2 mm (${((c.width ?? 0) / MM).toFixed(2)} mm)`);
    const pts = flattenPath(c.d).flatMap((l) => l.points);
    const b = bounds(pts);
    if (b.minX < edge || b.minY < edge || b.maxX > doc.width - edge || b.maxY > doc.height - edge) issues.push("cut line closer than 15 mm to the page edge");
  }
  if (!doc.items.some((i) => i.type === "text" && i.text.includes(SAFETY_NOTE))) issues.push("safety note missing");
  return [...new Set(issues)];
}

// ───────── Coloured art (for colour sorting) ─────────


/** Area of a polygon (shoelace), for finding a picture's main colour. */
const area = (p: Pt[]) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0)) / 2;

/** The colour of the biggest region of a picture ("red"), if it has one. */
export function mainColour(art: Art): string | null {
  let best: { c: string; a: number } | null = null;
  for (const part of art.parts) {
    if (part.kind !== "region" || !part.color || part.color === "white" || part.color === "black") continue;
    const a = flattenPath(part.d).reduce((s, l) => s + area(l.points), 0);
    if (!best || a > best.a) best = { c: part.color, a };
  }
  return best?.c ?? null;
}

/** Draws a picture filled with its own colours (print in colour). */
export function drawArtColoured(doc: SheetDoc, art: Art, x: number, y: number, size: number) {
  const { scale, ox, oy } = artTransform(art, x, y, size);
  const width = Math.max(1.2, size * 0.03);
  for (const part of art.parts) {
    if (part.kind === "detail") doc.items.push({ type: "path", d: part.d, x: ox, y: oy, scale, fill: INK.outline });
    else doc.items.push({ type: "path", d: part.d, x: ox, y: oy, scale, stroke: INK.outline, width, fill: part.kind === "region" ? (COLOUR_HEX[part.color ?? ""] ?? "#FFFFFF") : undefined });
  }
}

/** Solid black silhouette of a picture (for "match the shadow"). */
export function drawShadow(doc: SheetDoc, art: Art, x: number, y: number, size: number) {
  const { scale, ox, oy } = artTransform(art, x, y, size);
  for (const part of art.parts) if (part.kind === "region") doc.items.push({ type: "path", d: part.d, x: ox, y: oy, scale, fill: "#3A4250", stroke: "#3A4250", width: 1 });
}
