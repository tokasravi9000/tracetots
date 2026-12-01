import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Devanagari text shaping with HarfBuzz (harfbuzzjs, WebAssembly).
 *
 * pdf-lib/fontkit cannot do Indic shaping (matra reordering, half forms, conjuncts),
 * so Hindi text is shaped here and turned into glyph outlines (SVG path data in
 * page points). Those outlines are drawn like any other path, so PDF and preview
 * look identical and no font is embedded.
 *
 * Call `await ensureShaper()` once before using the sync functions (runGenerator does).
 */

export type DevaFont = "text" | "text-bold" | "trace" | "trace-bold";

type HB = typeof import("harfbuzzjs");
type Loaded = { hb: HB; fonts: Record<DevaFont, { font: InstanceType<HB["Font"]>; upem: number }> };

const DIR = path.join(process.cwd(), "src/assets/fonts/devanagari");
/** Fonts (all SIL OFL 1.1, licences in the same folder, listed in src/assets/fonts/manifest.json). */
const FILES: Record<DevaFont, { file: string; wght?: number }> = {
  text: { file: "NotoSansDevanagari.ttf", wght: 400 },
  "text-bold": { file: "NotoSansDevanagari.ttf", wght: 700 },
  trace: { file: "Hind-Medium.ttf" },
  "trace-bold": { file: "Hind-SemiBold.ttf" },
};

let loaded: Loaded | null = null;
let loading: Promise<Loaded> | null = null;

export async function ensureShaper() {
  if (loaded) return;
  loading ??= (async () => {
    const hb = await import("harfbuzzjs");
    const fonts = {} as Loaded["fonts"];
    for (const [key, { file, wght }] of Object.entries(FILES) as [DevaFont, (typeof FILES)[DevaFont]][]) {
      const face = new hb.Face(new hb.Blob(readFileSync(path.join(DIR, file))));
      const font = new hb.Font(face);
      if (wght) font.setVariations([new hb.Variation("wght", wght)]);
      fonts[key] = { font, upem: face.upem };
    }
    return { hb, fonts };
  })();
  loaded = await loading;
}

function need() {
  if (!loaded) throw new Error("Devanagari shaper not ready: call `await ensureShaper()` first.");
  return loaded;
}

export const DEVANAGARI = /[ऀ-ॿ꣠-ꣿ]/;
export const hasDevanagari = (s: string) => DEVANAGARI.test(s);

export type ShapedGlyph = { gid: number; cluster: number; d: string; x: number; advance: number };
export type Shaped = {
  /** All glyph outlines as one path, positioned with the baseline at `y`. */
  d: string;
  width: number;
  glyphs: ShapedGlyph[];
  /** Bounding box of the ink in page points. */
  box: { minX: number; minY: number; maxX: number; maxY: number };
};

const r = (n: number) => Math.round(n * 100) / 100;

/**
 * Shapes `text` with HarfBuzz and returns outlines at `size` points, with the left
 * edge at `x` and the baseline at `y` (page coordinates, y down).
 */
export function shape(text: string, opts: { x?: number; y?: number; size: number; font?: DevaFont; align?: "left" | "center" | "right" }): Shaped {
  const { hb, fonts } = need();
  const { font, upem } = fonts[opts.font ?? "text"];
  const buf = new hb.Buffer();
  buf.addText(text.normalize("NFC"));
  buf.guessSegmentProperties();
  hb.shape(font, buf);
  const infos = buf.getGlyphInfos();
  const pos = buf.getGlyphPositions();
  const s = opts.size / upem;
  const width = pos.reduce((w, p) => w + p.xAdvance, 0) * s;
  const x0 = (opts.x ?? 0) - (opts.align === "center" ? width / 2 : opts.align === "right" ? width : 0);
  const y0 = opts.y ?? 0;
  let pen = 0;
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const glyphs: ShapedGlyph[] = infos.map((info, i) => {
    const p = pos[i]!;
    const gx = x0 + (pen + p.xOffset) * s;
    const gy = y0 - p.yOffset * s;
    const parts: string[] = [];
    for (const cmd of font.glyphToJson(info.codepoint)) {
      const v = cmd.values;
      const pts: string[] = [];
      for (let k = 0; k < v.length; k += 2) {
        const X = gx + v[k]! * s;
        const Y = gy - v[k + 1]! * s;
        box.minX = Math.min(box.minX, X);
        box.maxX = Math.max(box.maxX, X);
        box.minY = Math.min(box.minY, Y);
        box.maxY = Math.max(box.maxY, Y);
        pts.push(`${r(X)} ${r(Y)}`);
      }
      parts.push(cmd.type + pts.join(" "));
    }
    const g = { gid: info.codepoint, cluster: info.cluster, d: parts.join(""), x: gx, advance: p.xAdvance * s };
    pen += p.xAdvance;
    return g;
  });
  if (!glyphs.some((g) => g.d)) Object.assign(box, { minX: x0, maxX: x0, minY: y0, maxY: y0 });
  return { d: glyphs.map((g) => g.d).join(""), width, glyphs, box };
}

/** Width of `text` in points without building outlines' positions twice. */
export const measure = (text: string, size: number, font: DevaFont = "text") => shape(text, { size, font }).width;

/**
 * Vertical guide positions for a letter size, measured from the font itself
 * (relative to the baseline, page y down, so values above the baseline are negative):
 *   top: top of matras above the headline (ि ी े ै)
 *   head: the shirorekha (headline)
 *   base: baseline
 *   bottom: bottom of matras below (ु ू ृ)
 */
export function guides(size: number, font: DevaFont = "trace") {
  const headline = shape("क", { size, font }).box.minY; // top of क = top of the shirorekha
  const upper = shape("कि", { size, font }).box.minY;
  const lower = shape("कु", { size, font }).box.maxY;
  return { top: upper, head: headline, base: 0, bottom: lower };
}

/** Font size that makes the headline-to-baseline height equal `height` points. */
export function sizeForBodyHeight(height: number, font: DevaFont = "trace") {
  const per = -guides(100, font).head / 100; // body height per point of font size
  return height / per;
}

export const MM = 72 / 25.4;
