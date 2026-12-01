import type { SheetDoc, SheetItem, Stroke } from "./doc";

/**
 * Writes a sheet as an SVG string. Client-safe: text items become <text>
 * (call outlineText() first on the server for a font-independent file).
 */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n = (v: number) => Math.round(v * 100) / 100;

function strokeAttrs(s: Stroke, scale = 1) {
  const attrs = [`fill="${s.fill ?? "none"}"`];
  if (s.stroke) {
    attrs.push(`stroke="${s.stroke}"`, `stroke-width="${n((s.width ?? 1) / scale)}"`);
    if (s.dash) attrs.push(`stroke-dasharray="${s.dash.map((v) => n(v / scale)).join(" ")}"`);
  }
  return attrs.join(" ");
}

function item(i: SheetItem): string {
  switch (i.type) {
    case "path":
      return `<path d="${i.d}" transform="translate(${n(i.x)} ${n(i.y)}) scale(${n(i.scale * 1000) / 1000})" ${strokeAttrs(i, i.scale)}/>`;
    case "line":
      return `<line x1="${n(i.x1)}" y1="${n(i.y1)}" x2="${n(i.x2)}" y2="${n(i.y2)}" ${strokeAttrs(i)}/>`;
    case "rect":
      return `<rect x="${n(i.x)}" y="${n(i.y)}" width="${n(i.w)}" height="${n(i.h)}" rx="${i.radius ?? 0}" ${strokeAttrs(i)}/>`;
    case "circle":
      return `<circle cx="${n(i.cx)}" cy="${n(i.cy)}" r="${n(i.r)}" ${strokeAttrs(i)}/>`;
    case "image": {
      const b64 =
        typeof btoa === "function" ? btoa(unescape(encodeURIComponent(i.svg))) : Buffer.from(i.svg).toString("base64");
      return `<image x="${n(i.x)}" y="${n(i.y)}" width="${n(i.w)}" height="${n(i.h)}" href="data:image/svg+xml;base64,${b64}"/>`;
    }
    case "text": {
      const anchor = i.align === "center" ? "middle" : i.align === "right" ? "end" : "start";
      return `<text x="${n(i.x)}" y="${n(i.y)}" font-size="${i.size}" font-weight="${i.weight === "bold" ? 700 : 400}" fill="${i.color ?? "#1D2939"}" text-anchor="${anchor}">${esc(i.text)}</text>`;
    }
  }
}

export function renderSvg(doc: SheetDoc, options: { pixelWidth?: number; fontFamily?: string } = {}) {
  const font = esc(options.fontFamily ?? "Andika, sans-serif");
  const w = options.pixelWidth ?? Math.round(doc.width * 2);
  const h = Math.round((w * doc.height) / doc.width);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(doc.width)} ${n(doc.height)}" width="${w}" height="${h}" stroke-linecap="round" stroke-linejoin="round" font-family="${font}">`,
    `<title>${esc(doc.title)}</title>`,
    `<rect width="100%" height="100%" fill="#FFFFFF"/>`,
    ...doc.items.map(item),
    `</svg>`,
  ].join("\n");
}
