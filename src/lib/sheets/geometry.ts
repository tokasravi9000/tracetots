/**
 * SVG path geometry: parse any path `d`, flatten it to polylines, and measure it.
 * Used for stroke-direction arrows, dot-to-dot points and colour-by-number labels.
 * Client-safe (no Node APIs).
 */

export type Pt = [number, number];
export type Polyline = { points: Pt[]; closed: boolean };

function tokenize(d: string) {
  const out: (string | number)[] = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push(m[1] ?? Number(m[2]));
  return out;
}

/** Arc endpoint parameterisation → center parameterisation, sampled as points. */
function arcPoints(
  x1: number,
  y1: number,
  rx: number,
  ry: number,
  phiDeg: number,
  large: number,
  sweep: number,
  x2: number,
  y2: number,
  steps: number,
): Pt[] {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const sign = large === sweep ? -1 : 1;
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const coef = sign * Math.sqrt(Math.max(0, num / den));
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const pts: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = t1 + (dt * i) / steps;
    pts.push([
      cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin,
      cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos,
    ]);
  }
  return pts;
}

/** Flattens a path into polylines (one per subpath). `steps` = points per curve segment. */
export function flattenPath(d: string, steps = 12): Polyline[] {
  const t = tokenize(d);
  const lines: Polyline[] = [];
  let cur: Polyline | null = null;
  let x = 0,
    y = 0,
    sx = 0,
    sy = 0;
  let lastCtrl: Pt | null = null;
  let lastCmd = "";
  let i = 0;
  let cmd = "";
  const n = () => t[i++] as number;
  const push = (p: Pt) => cur!.points.push(p);

  while (i < t.length) {
    if (typeof t[i] === "string") cmd = t[i++] as string;
    else if (cmd === "M") cmd = "L";
    else if (cmd === "m") cmd = "l";
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    if (C === "Z") {
      if (cur) {
        cur.closed = true;
        x = sx;
        y = sy;
      }
      lastCtrl = null;
      lastCmd = C;
      continue;
    }
    if (C === "M") {
      x = (rel ? x : 0) + n();
      y = (rel ? y : 0) + n();
      sx = x;
      sy = y;
      cur = { points: [[x, y]], closed: false };
      lines.push(cur);
      lastCtrl = null;
    } else {
      if (!cur) {
        cur = { points: [[x, y]], closed: false };
        lines.push(cur);
      }
      if (C === "L") {
        x = (rel ? x : 0) + n();
        y = (rel ? y : 0) + n();
        push([x, y]);
        lastCtrl = null;
      } else if (C === "H") {
        x = (rel ? x : 0) + n();
        push([x, y]);
        lastCtrl = null;
      } else if (C === "V") {
        y = (rel ? y : 0) + n();
        push([x, y]);
        lastCtrl = null;
      } else if (C === "C" || C === "S") {
        let c1: Pt;
        if (C === "C") c1 = [(rel ? x : 0) + n(), (rel ? y : 0) + n()];
        else
          c1 = lastCtrl && (lastCmd === "C" || lastCmd === "S") ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y];
        const c2: Pt = [(rel ? x : 0) + n(), (rel ? y : 0) + n()];
        const e: Pt = [(rel ? x : 0) + n(), (rel ? y : 0) + n()];
        for (let k = 1; k <= steps; k++) {
          const s = k / steps;
          const a = (1 - s) ** 3,
            b = 3 * (1 - s) ** 2 * s,
            c = 3 * (1 - s) * s * s,
            dd = s ** 3;
          push([a * x + b * c1[0] + c * c2[0] + dd * e[0], a * y + b * c1[1] + c * c2[1] + dd * e[1]]);
        }
        lastCtrl = c2;
        [x, y] = e;
      } else if (C === "Q" || C === "T") {
        let c1: Pt;
        if (C === "Q") c1 = [(rel ? x : 0) + n(), (rel ? y : 0) + n()];
        else
          c1 = lastCtrl && (lastCmd === "Q" || lastCmd === "T") ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y];
        const e: Pt = [(rel ? x : 0) + n(), (rel ? y : 0) + n()];
        for (let k = 1; k <= steps; k++) {
          const s = k / steps;
          push([
            (1 - s) ** 2 * x + 2 * (1 - s) * s * c1[0] + s * s * e[0],
            (1 - s) ** 2 * y + 2 * (1 - s) * s * c1[1] + s * s * e[1],
          ]);
        }
        lastCtrl = c1;
        [x, y] = e;
      } else if (C === "A") {
        const rx = n(),
          ry = n(),
          rot = n(),
          large = n(),
          sweep = n();
        const ex = (rel ? x : 0) + n();
        const ey = (rel ? y : 0) + n();
        for (const p of arcPoints(x, y, rx, ry, rot, large, sweep, ex, ey, steps * 2)) push(p);
        x = ex;
        y = ey;
        lastCtrl = null;
      } else {
        i++; // unknown token, skip
      }
    }
    lastCmd = C;
  }
  return lines.filter((l) => l.points.length > 1);
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function polylineLength(p: Pt[], closed = false) {
  let len = 0;
  for (let i = 1; i < p.length; i++) len += dist(p[i - 1]!, p[i]!);
  if (closed && p.length > 1) len += dist(p[p.length - 1]!, p[0]!);
  return len;
}

/** `count` points evenly spaced along a polyline (walking the closing edge too when closed). */
export function samplePolyline(points: Pt[], count: number, closed: boolean): Pt[] {
  const pts = closed ? [...points, points[0]!] : points;
  const total = polylineLength(pts);
  const step = total / (closed ? count : Math.max(1, count - 1));
  const out: Pt[] = [];
  let seg = 0;
  let segStart = 0;
  for (let k = 0; k < count; k++) {
    const target = k * step;
    while (seg < pts.length - 2 && segStart + dist(pts[seg]!, pts[seg + 1]!) < target) {
      segStart += dist(pts[seg]!, pts[seg + 1]!);
      seg++;
    }
    const a = pts[seg]!;
    const b = pts[seg + 1] ?? a;
    const len = dist(a, b) || 1;
    const f = Math.min(1, Math.max(0, (target - segStart) / len));
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}

export function pointInPolygon([x, y]: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

export function distToPolygon(p: Pt, poly: Pt[]) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    best = Math.min(best, distToSegment(p, poly[j]!, poly[i]!));
  return best;
}

/**
 * A good place for a label inside `poly`: the grid point furthest from its edges
 * that is not covered by any of the `covers` polygons (shapes drawn on top).
 */
export function labelPoint(poly: Pt[], covers: Pt[][] = [], grid = 24): { point: Pt; room: number } | null {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let best: { point: Pt; room: number } | null = null;
  for (let gx = 1; gx < grid; gx++) {
    for (let gy = 1; gy < grid; gy++) {
      const p: Pt = [minX + ((maxX - minX) * gx) / grid, minY + ((maxY - minY) * gy) / grid];
      if (!pointInPolygon(p, poly) || covers.some((c) => pointInPolygon(p, c))) continue;
      let room = distToPolygon(p, poly);
      for (const c of covers) room = Math.min(room, distToPolygon(p, c));
      if (!best || room > best.room) best = { point: p, room };
    }
  }
  return best;
}

export function bounds(points: Pt[]) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** Direction (unit vector) at the start of each subpath, for stroke arrows. */
export function strokeStarts(d: string): { start: Pt; dir: Pt }[] {
  return flattenPath(d, 8).map(({ points }) => {
    const start = points[0]!;
    const next = points.find((p) => dist(p, start) > 2) ?? points[points.length - 1]!;
    const len = dist(start, next) || 1;
    return { start, dir: [(next[0] - start[0]) / len, (next[1] - start[1]) / len] as Pt };
  });
}
