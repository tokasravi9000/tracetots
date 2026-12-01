import "server-only";
import { LineCapStyle, PDFDocument, rgb, type PDFImage } from "pdf-lib";
import { Resvg } from "@resvg/resvg-js";
import type { SheetDoc } from "./doc";
import { outlineText } from "./text";
import { ensureShaper } from "./devanagari";

const color = (hex?: string) => {
  if (!hex) return undefined;
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const roundedRectPath = (w: number, h: number, r: number) =>
  `M${r} 0 L${w - r} 0 A${r} ${r} 0 0 1 ${w} ${r} L${w} ${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} L${r} ${h} A${r} ${r} 0 0 1 0 ${h - r} L0 ${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

/** Writes one or more sheets as pages of a single PDF. */
export async function renderPdf(sheets: SheetDoc[], meta: { title: string }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(meta.title);
  pdf.setAuthor("TraceTots");
  pdf.setCreator("TraceTots");
  pdf.setProducer("TraceTots");

  // Raster pictures are rendered once at ~300 dpi and reused across pages.
  const images = new Map<string, PDFImage>();
  const embedSvg = async (svg: string, widthPt: number) => {
    const key = `${widthPt.toFixed(0)}:${svg}`;
    let img = images.get(key);
    if (!img) {
      const png = new Resvg(svg, {
        fitTo: { mode: "width", value: Math.round((widthPt / 72) * 300) },
        background: "rgba(255,255,255,0)",
      })
        .render()
        .asPng();
      img = await pdf.embedPng(png);
      images.set(key, img);
    }
    return img;
  };

  await ensureShaper();
  for (const sheet of sheets.map(outlineText)) {
    const page = pdf.addPage([sheet.width, sheet.height]);
    const H = sheet.height;
    const cap = { borderLineCap: LineCapStyle.Round };

    for (const item of sheet.items) {
      switch (item.type) {
        case "path":
          // pdf-lib scales line width and dashes with the path, so divide them back out.
          page.drawSvgPath(item.d, {
            x: item.x,
            y: H - item.y,
            scale: item.scale,
            borderColor: color(item.stroke),
            borderWidth: item.stroke ? (item.width ?? 1) / item.scale : undefined,
            borderDashArray: item.dash?.map((v) => v / item.scale),
            color: color(item.fill),
            ...cap,
          });
          break;
        case "line":
          page.drawLine({
            start: { x: item.x1, y: H - item.y1 },
            end: { x: item.x2, y: H - item.y2 },
            thickness: item.width ?? 1,
            color: color(item.stroke ?? "#000000"),
            dashArray: item.dash,
            lineCap: item.dash ? LineCapStyle.Butt : LineCapStyle.Round,
          });
          break;
        case "rect":
          if (item.radius) {
            page.drawSvgPath(roundedRectPath(item.w, item.h, item.radius), {
              x: item.x,
              y: H - item.y,
              borderColor: color(item.stroke),
              borderWidth: item.stroke ? (item.width ?? 1) : undefined,
              borderDashArray: item.dash,
              color: color(item.fill),
            });
          } else {
            page.drawRectangle({
              x: item.x,
              y: H - item.y - item.h,
              width: item.w,
              height: item.h,
              borderColor: color(item.stroke),
              borderWidth: item.stroke ? (item.width ?? 1) : 0,
              borderDashArray: item.dash,
              color: color(item.fill),
            });
          }
          break;
        case "circle":
          page.drawCircle({
            x: item.cx,
            y: H - item.cy,
            size: item.r,
            borderColor: color(item.stroke),
            borderWidth: item.stroke ? (item.width ?? 1) : 0,
            borderDashArray: item.dash,
            color: color(item.fill),
          });
          break;
        case "image": {
          const img = await embedSvg(item.svg, item.w);
          page.drawImage(img, { x: item.x, y: H - item.y - item.h, width: item.w, height: item.h });
          break;
        }
        case "text":
          break; // already converted to paths by outlineText
      }
    }
  }
  return pdf.save();
}
