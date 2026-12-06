import "server-only";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { SheetDoc } from "./doc";
import { renderSvg } from "./render-svg";
import { outlineText } from "./text";

/**
 * Preview images: PNGs with a light diagonal "TraceTots preview" watermark,
 * so the preview is clear on screen but not a clean printable copy.
 * The PDFs people download have no watermark.
 */

export const PREVIEW_WIDTH = 1240; // A4 at 150 dpi
const FONT_FILES = [path.join(process.cwd(), "src/assets/fonts/Andika-Bold.ttf")];

function watermark(width: number, height: number) {
  const size = width * 0.042;
  const rows: string[] = [];
  for (let y = -height; y < height * 2; y += size * 5) {
    for (let x = -width; x < width * 2; x += size * 11) {
      rows.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">TraceTots preview</text>`);
    }
  }
  return `<g transform="rotate(-28 ${width / 2} ${height / 2})" font-family="Andika" font-weight="700" font-size="${size.toFixed(1)}" fill="#1F4FD1" fill-opacity="0.11">${rows.join("")}</g>`;
}

function toPng(svg: string, width = PREVIEW_WIDTH) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    background: "#ffffff",
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: "Andika" },
  });
  const image = resvg.render();
  return { png: new Uint8Array(image.asPng()), width: image.width, height: image.height };
}

/** Watermarked PNG preview of a generated sheet. */
export function sheetPreviewPng(doc: SheetDoc) {
  const svg = renderSvg(outlineText(doc), { pixelWidth: PREVIEW_WIDTH });
  return toPng(svg.replace("</svg>", `${watermark(doc.width, doc.height)}</svg>`));
}

/** Clean PNG of a generated sheet (no watermark) at the given dots per inch: the "Download as image" file. */
export function sheetPng(doc: SheetDoc, dpi: number) {
  const width = Math.round((doc.width / 72) * dpi);
  return toPng(renderSvg(outlineText(doc), { pixelWidth: width }), width);
}

/** Watermarks an uploaded preview image (PNG / JPEG / WebP). */
export function watermarkImage(bytes: Uint8Array, mime: string, width: number, height: number) {
  const href = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image href="${href}" width="${width}" height="${height}"/>${watermark(width, height)}</svg>`;
  return toPng(svg);
}

/** Reads width/height from PNG, JPEG or WebP headers; returns null for anything else. */
export function imageInfo(bytes: Uint8Array): { mime: string; width: number; height: number } | null {
  const b = Buffer.from(bytes);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) {
    return { mime: "image/png", width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { mime: "image/jpeg", height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    return null;
  }
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8X")
      return { mime: "image/webp", width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8 ")
      return { mime: "image/webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { mime: "image/webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}
