/**
 * Minimal SVG parser for the picture library. Supports the shapes simple line art
 * uses: path, circle, ellipse, rect, line, polyline, polygon (no transforms).
 * Anything else marks the picture as "raster only" (fine for colouring pages).
 */

export type ArtPart = {
  d: string;
  /** region = closed shape you can colour; line = open stroke; detail = small solid black bit (eyes). */
  kind: "region" | "line" | "detail";
  /** Suggested colour for colour-by-number (from data-color). */
  color?: string;
};

export type ParsedSvg = {
  viewBox: [number, number, number, number];
  parts: ArtPart[];
  /** false when the SVG uses features we can't turn into paths (transforms, text, images...). */
  vector: boolean;
};

const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"|\\s${name}\\s*=\\s*'([^']*)'`, "i").exec(tag);
  return m ? (m[1] ?? m[2]) : undefined;
};
const num = (tag: string, name: string, fallback = 0) => {
  const v = attr(tag, name);
  return v === undefined ? fallback : parseFloat(v);
};

const isBlack = (v?: string) => !!v && /^(#000(000)?|black|#1d2939)$/i.test(v.trim());
const isNone = (v?: string) => !!v && v.trim().toLowerCase() === "none";

function ellipsePath(cx: number, cy: number, rx: number, ry: number) {
  return `M${cx + rx} ${cy} A${rx} ${ry} 0 1 1 ${cx - rx} ${cy} A${rx} ${ry} 0 1 1 ${cx + rx} ${cy} Z`;
}

function rectPath(x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  if (!r) return `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  return `M${x + r} ${y} L${x + w - r} ${y} A${r} ${r} 0 0 1 ${x + w} ${y + r} L${x + w} ${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} L${x + r} ${y + h} A${r} ${r} 0 0 1 ${x} ${y + h - r} L${x} ${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
}

export function parseSvg(svg: string): ParsedSvg {
  const vb = attr(svg.slice(0, svg.indexOf(">") + 1), "viewBox")
    ?.split(/[\s,]+/)
    .map(Number);
  const rootTag = /<svg[^>]*>/i.exec(svg)?.[0] ?? "";
  const viewBox: [number, number, number, number] =
    vb && vb.length === 4 && vb.every(Number.isFinite)
      ? (vb as [number, number, number, number])
      : [0, 0, num(rootTag, "width", 100), num(rootTag, "height", 100)];

  const body = svg.replace(/<title[\s\S]*?<\/title>|<desc[\s\S]*?<\/desc>|<!--[\s\S]*?-->/gi, "");
  let vector = !/\btransform\s*=|<(use|image|text|mask|clipPath|pattern|linearGradient|radialGradient|filter)\b/i.test(
    body,
  );

  // Default fill comes from the closest <g> (good enough for flat files like ours).
  const groupFill = attr(/<g\b[^>]*>/i.exec(body)?.[0] ?? "", "fill");
  const parts: ArtPart[] = [];
  const re = /<(path|circle|ellipse|rect|line|polyline|polygon)\b[^>]*\/?>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const tag = m[0];
    const type = m[1]!.toLowerCase();
    let d: string | undefined;
    let open = false;
    switch (type) {
      case "path":
        d = attr(tag, "d");
        open = !/z\s*$/i.test(d ?? "");
        break;
      case "circle":
        d = ellipsePath(num(tag, "cx"), num(tag, "cy"), num(tag, "r"), num(tag, "r"));
        break;
      case "ellipse":
        d = ellipsePath(num(tag, "cx"), num(tag, "cy"), num(tag, "rx"), num(tag, "ry"));
        break;
      case "rect":
        d = rectPath(
          num(tag, "x"),
          num(tag, "y"),
          num(tag, "width"),
          num(tag, "height"),
          num(tag, "rx", num(tag, "ry")),
        );
        break;
      case "line":
        d = `M${num(tag, "x1")} ${num(tag, "y1")} L${num(tag, "x2")} ${num(tag, "y2")}`;
        open = true;
        break;
      case "polyline":
      case "polygon": {
        const pts = (attr(tag, "points") ?? "")
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        if (pts.length >= 4) {
          d =
            `M${pts[0]} ${pts[1]}` +
            pts.slice(2).reduce((s, v, i, a) => (i % 2 === 0 ? `${s} L${v} ${a[i + 1]}` : s), "");
          if (type === "polygon") d += " Z";
          else open = true;
        }
        break;
      }
    }
    if (!d) {
      vector = false;
      continue;
    }
    const fill = attr(tag, "fill") ?? groupFill;
    const stroke = attr(tag, "stroke");
    const kind: ArtPart["kind"] =
      isNone(fill) || open ? "line" : isBlack(fill) && (isNone(stroke) || !stroke) ? "detail" : "region";
    parts.push({ d, kind, color: attr(tag, "data-color") });
  }
  if (!parts.length) vector = false;
  return { viewBox, parts, vector };
}
