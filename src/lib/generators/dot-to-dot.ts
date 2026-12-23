import "server-only";
import { MARGIN, contentWidth } from "@/lib/sheets/blocks";
import { loadArt, type Art } from "@/lib/art/library";
import { artTransform } from "@/lib/art/draw";
import { bounds, flattenPath, samplePolyline, type Pt } from "@/lib/sheets/geometry";
import { bottom, makeGenerate, page, INK } from "./common";
import { text } from "./layout";
import type { Generator } from "./types";

const area = (p: Pt[]) =>
  Math.abs(
    p.reduce((s, [x, y], i) => {
      const [nx, ny] = p[(i + 1) % p.length]!;
      return s + x * ny - nx * y;
    }, 0) / 2,
  );

/** The picture's main outline: the largest closed region. */
function mainOutline(art: Art) {
  let best: { index: number; points: Pt[]; area: number } | null = null;
  art.parts.forEach((part, index) => {
    if (part.kind !== "region") return;
    const poly = flattenPath(part.d, 10)[0];
    if (!poly || !poly.closed) return;
    const a = area(poly.points);
    if (!best || a > best.area) best = { index, points: poly.points, area: a };
  });
  return best as { index: number; points: Pt[]; area: number } | null;
}

/** Pictures with a clear, big outline make good dot-to-dots. */
function suitable(art: Art) {
  if (!art.vector) return false;
  const main = mainOutline(art);
  if (!main) return false;
  const b = bounds(main.points);
  const [, , vw, vh] = art.viewBox;
  return main.area > vw * vh * 0.18 && b.maxX - b.minX > vw * 0.4 && b.maxY - b.minY > vh * 0.4;
}

export const generator: Generator = {
  section: "dot-to-dot",
  name: "Dot-to-dot",
  description: "Join the numbered dots to find the picture, then colour it. 1 to 10 and 1 to 20.",
  category: "puzzles",
  subject: "numeracy",
  target: 50,
  combos: () =>
    [10, 20].flatMap((n) =>
      loadArt({ seasonal: true })
        .filter(suitable)
        .map((a) => ({
          ageGroup: n === 10 ? ("4-5" as const) : ("5-6" as const),
          theme: a.theme,
          difficulty: n === 10 ? ("EASY" as const) : ("MEDIUM" as const),
          variant: `${a.id}:${n}`,
        })),
    ),
  spec: ({ variant }) => {
    const [artId, ns] = variant.split(":") as [string, string];
    const n = Number(ns);
    const art = loadArt({ seasonal: true }).find((a) => a.id === artId)!;
    const title = `Dot-to-dot 1–${n}: what is it?`;
    return {
      title: `Dot-to-dot 1–${n}: ${art.word}`,
      slug: `dot-to-dot-${art.name}-1-${n}`,
      description: `Join the dots from 1 to ${n} to find ${art.proper ? "" : "a hidden "}${art.word}. Then colour it in.`,
      tags: ["dot-to-dot", `numbers-1-${n}`, art.theme],
      skills: ["number-recognition", "pencil-control"],
      grades: n === 10 ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(paper, title, `Join the dots from 1 to ${n}. Then colour the picture.`, (doc, top) => {
          const size = Math.min(contentWidth(doc), bottom(doc) - top - 20);
          const x = MARGIN + (contentWidth(doc) - size) / 2;
          const { scale, ox, oy } = artTransform(art, x, top + 6, size);
          const main = mainOutline(art)!;
          // Other parts drawn faintly so the finished picture makes sense.
          art.parts.forEach((p, i) => {
            if (i === main.index) return;
            if (p.kind === "detail") doc.items.push({ type: "path", d: p.d, x: ox, y: oy, scale, fill: "#9AA3AF" });
            else
              doc.items.push({
                type: "path",
                d: p.d,
                x: ox,
                y: oy,
                scale,
                stroke: "#9AA3AF",
                width: 1.6,
                fill: p.kind === "region" ? "#FFFFFF" : undefined,
              });
          });
          // Clockwise, starting at the top-most point.
          let pts = main.points;
          const signed = pts.reduce((s, [px, py], i) => {
            const [nx, ny] = pts[(i + 1) % pts.length]!;
            return s + px * ny - nx * py;
          }, 0);
          if (signed < 0) pts = [...pts].reverse();
          const topIdx = pts.reduce((bi, p, i) => (p[1] < pts[bi]![1] ? i : bi), 0);
          pts = [...pts.slice(topIdx), ...pts.slice(0, topIdx)];
          const dots = samplePolyline(pts, n, true).map(([px, py]) => [ox + px * scale, oy + py * scale] as Pt);
          const cx = dots.reduce((s, p) => s + p[0], 0) / n,
            cy = dots.reduce((s, p) => s + p[1], 0) / n;
          dots.forEach(([px, py], i) => {
            doc.items.push({ type: "circle", cx: px, cy: py, r: 3.6, fill: i === 0 ? "#2E9E5B" : INK.text });
            const dx = px - cx,
              dy = py - cy,
              len = Math.hypot(dx, dy) || 1;
            text(doc, String(i + 1), px + (dx / len) * 14, py + (dy / len) * 14 + 5, 13, {
              bold: true,
              align: "center",
              color: i === 0 ? "#2E9E5B" : INK.text,
            });
          });
        }),
    };
  },
};
export const generate = makeGenerate(generator);
