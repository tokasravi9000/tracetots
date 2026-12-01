/**
 * Single-stroke "ball-and-stick" school print alphabet.
 *
 * Normal fonts are outlines; tracing sheets need a single centre line that
 * can be drawn dashed. Each glyph is an SVG path on a handwriting grid:
 *
 *   y = 0    ── top line (capitals, ascenders)
 *   y = 50   - - dashed midline (x-height)
 *   y = 100  ── baseline
 *   y = 140     descender limit (g, j, p, q, y)
 *
 * `w` is the advance width (ink width). `dots` are drawn as solid dots
 * (i, j). This file is safe to import on the client (live previews).
 */

export type Glyph = { w: number; d: string; dots?: [number, number][] };

/**
 * Full circle centred at (cx, cy), drawn the way children are taught:
 * start at "2 o'clock" and go anticlockwise, like the letter c.
 */
const circle = (cx: number, cy: number, r: number) => {
  const sx = +(cx + r * 0.866).toFixed(2);
  const sy = +(cy - r * 0.5).toFixed(2);
  const ox = +(cx - r * 0.866).toFixed(2);
  const oy = +(cy + r * 0.5).toFixed(2);
  return `M${sx} ${sy} A${r} ${r} 0 1 0 ${ox} ${oy} A${r} ${r} 0 1 0 ${sx} ${sy}`;
};

/** Lowercase bowl used by a, b, d, g, o, p, q (centre x=25, on the x-height band). */
const bowl = circle(25, 75, 25);

export const GRID = { top: 0, mid: 50, base: 100, desc: 140 } as const;
export const LETTER_GAP = 22;
export const SPACE_WIDTH = 50;

export const GLYPHS: Record<string, Glyph> = {
  // ── Capitals ──
  A: { w: 64, d: "M32 0 L0 100 M32 0 L64 100 M11 66 L53 66" },
  B: { w: 56, d: "M0 0 L0 100 M0 0 L28 0 A24 24 0 0 1 28 48 L0 48 M0 48 L30 48 A26 26 0 0 1 30 100 L0 100" },
  C: { w: 86, d: "M85.4 14.6 A50 50 0 1 0 85.4 85.4" },
  D: { w: 72, d: "M0 0 L0 100 L22 100 A50 50 0 0 0 22 0 L0 0" },
  E: { w: 50, d: "M0 0 L0 100 M0 0 L50 0 M0 50 L40 50 M0 100 L50 100" },
  F: { w: 50, d: "M0 0 L0 100 M0 0 L50 0 M0 50 L40 50" },
  G: { w: 100, d: "M85.4 14.6 A50 50 0 1 0 100 50 L58 50" },
  H: { w: 60, d: "M0 0 L0 100 M60 0 L60 100 M0 50 L60 50" },
  I: { w: 32, d: "M0 0 L32 0 M16 0 L16 100 M0 100 L32 100" },
  J: { w: 50, d: "M50 0 L50 72 A25 25 0 0 1 0 72" },
  K: { w: 56, d: "M0 0 L0 100 M56 0 L0 58 M20 38 L58 100" },
  L: { w: 50, d: "M0 0 L0 100 L50 100" },
  M: { w: 76, d: "M0 0 L0 100 M0 0 L38 72 L76 0 L76 100" },
  N: { w: 62, d: "M0 0 L0 100 M0 0 L62 100 L62 0" },
  O: { w: 100, d: circle(50, 50, 50) },
  P: { w: 52, d: "M0 0 L0 100 M0 0 L27 0 A25 25 0 0 1 27 50 L0 50" },
  Q: { w: 100, d: `${circle(50, 50, 50)} M62 70 L100 106` },
  R: { w: 58, d: "M0 0 L0 100 M0 0 L27 0 A25 25 0 0 1 27 50 L0 50 M24 50 L58 100" },
  S: { w: 60, d: "M58 16 C50 -2 4 -4 4 24 C4 50 58 44 58 74 C58 104 8 106 0 84" },
  T: { w: 64, d: "M0 0 L64 0 M32 0 L32 100" },
  U: { w: 62, d: "M0 0 L0 69 A31 31 0 0 0 62 69 L62 0" },
  V: { w: 64, d: "M0 0 L32 100 L64 0" },
  W: { w: 90, d: "M0 0 L22 100 L45 30 L68 100 L90 0" },
  X: { w: 60, d: "M0 0 L60 100 M60 0 L0 100" },
  Y: { w: 64, d: "M0 0 L32 50 L64 0 M32 50 L32 100" },
  Z: { w: 60, d: "M0 0 L60 0 L0 100 L60 100" },

  // ── Lowercase ──
  a: { w: 50, d: `${bowl} M50 50 L50 100` },
  b: { w: 50, d: `M0 0 L0 100 ${bowl}` },
  c: { w: 46, d: "M45 60 A25 25 0 1 0 45 90" },
  d: { w: 50, d: `${bowl} M50 0 L50 100` },
  e: { w: 50, d: "M0 75 L50 75 A25 25 0 1 0 42.7 92.7" },
  f: { w: 40, d: "M40 8 C34 -2 14 -3 14 20 L14 100 M0 50 L34 50" },
  g: { w: 50, d: `${bowl} M50 50 L50 118 A25 22 0 0 1 2 124` },
  h: { w: 48, d: "M0 0 L0 100 M0 74 A24 24 0 0 1 48 74 L48 100" },
  i: { w: 0, d: "M0 50 L0 100", dots: [[0, 28]] },
  j: { w: 30, d: "M30 50 L30 122 A15 15 0 0 1 0 122", dots: [[30, 28]] },
  k: { w: 44, d: "M0 0 L0 100 M42 50 L0 82 M14 72 L44 100" },
  l: { w: 0, d: "M0 0 L0 100" },
  m: { w: 80, d: "M0 50 L0 100 M0 72 A20 20 0 0 1 40 72 L40 100 M40 72 A20 20 0 0 1 80 72 L80 100" },
  n: { w: 44, d: "M0 50 L0 100 M0 72 A22 22 0 0 1 44 72 L44 100" },
  o: { w: 50, d: bowl },
  p: { w: 50, d: `M0 50 L0 140 ${bowl}` },
  q: { w: 50, d: `${bowl} M50 50 L50 140` },
  r: { w: 38, d: "M0 50 L0 100 M0 70 C8 52 26 48 38 54" },
  s: { w: 42, d: "M40 57 C30 46 2 48 3 62 C4 76 41 72 42 87 C43 103 8 104 0 92" },
  t: { w: 32, d: "M14 8 L14 100 M0 50 L32 50" },
  u: { w: 44, d: "M0 50 L0 78 A22 22 0 0 0 44 78 M44 50 L44 100" },
  v: { w: 46, d: "M0 50 L23 100 L46 50" },
  w: { w: 70, d: "M0 50 L16 100 L35 60 L54 100 L70 50" },
  x: { w: 44, d: "M0 50 L44 100 M44 50 L0 100" },
  y: { w: 46, d: "M0 50 L26 100 M46 50 L12 140" },
  z: { w: 44, d: "M0 50 L44 50 L0 100 L44 100" },

  // ── Digits ──
  "0": { w: 60, d: "M30 0 A30 50 0 1 0 30 100 A30 50 0 1 0 30 0" },
  "1": { w: 30, d: "M0 22 L30 0 L30 100" },
  "2": { w: 60, d: "M3 25 C3 -6 57 -6 57 26 C57 52 4 70 0 100 L60 100" },
  "3": { w: 58, d: "M4 12 C18 -6 56 -4 56 23 C56 44 36 48 24 48 C42 48 58 56 58 75 C58 104 14 106 2 88" },
  "4": { w: 62, d: "M40 0 L0 70 L62 70 M46 0 L46 100" },
  "5": { w: 58, d: "M54 0 L8 0 L4 46 C20 32 58 36 58 68 C58 103 14 106 2 88" },
  "6": { w: 58, d: `M50 6 C30 -8 2 8 2 70 ${circle(30, 70, 28)}` },
  "7": { w: 60, d: "M0 0 L60 0 L18 100" },
  "8": { w: 60, d: `${circle(30, 24, 24)} ${circle(30, 74, 26)}` },
  "9": { w: 58, d: `${circle(30, 30, 28)} M58 30 C58 70 44 100 10 100` },
};

export function hasGlyph(char: string) {
  return char === " " || char in GLYPHS;
}

export type PlacedGlyph = { char: string; x: number; glyph: Glyph };

/** Lays out a string on the grid. Unknown characters are skipped. Returns glyphs and total width. */
export function layoutText(text: string): { glyphs: PlacedGlyph[]; width: number } {
  const glyphs: PlacedGlyph[] = [];
  let x = 0;
  for (const char of text) {
    if (char === " ") {
      x += SPACE_WIDTH;
      continue;
    }
    const glyph = GLYPHS[char];
    if (!glyph) continue;
    glyphs.push({ char, x, glyph });
    x += glyph.w + LETTER_GAP;
  }
  return { glyphs, width: Math.max(0, x - LETTER_GAP) };
}
