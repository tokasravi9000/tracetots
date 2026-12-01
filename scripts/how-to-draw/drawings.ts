/**
 * Source of the 40 original "How to Draw" drawings (drawn for TraceTots, CC0).
 * Each step adds 1–2 parts made of shapes a child knows. 200 × 200 box.
 * `npm run drawings:make` turns these into public/art/how-to-draw/<theme>/<name>.svg
 * plus the manifest; edit here and re-run, or upload an SVG in Admin → Drawings.
 */

// ───────── Shape helpers (all output plain path data) ─────────
export const C = (cx: number, cy: number, r: number) => `M${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} Z`;
export const E = (cx: number, cy: number, rx: number, ry: number) => `M${cx + rx} ${cy} A${rx} ${ry} 0 1 1 ${cx - rx} ${cy} A${rx} ${ry} 0 1 1 ${cx + rx} ${cy} Z`;
export const L = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1} L${x2} ${y2}`;
export const P = (...pts: number[]) => `M${pts.slice(0, 2).join(" ")} ${pts.slice(2).reduce<string[]>((a, v, i) => (i % 2 ? a : [...a, `L${v} ${pts[i + 3]}`]), []).join(" ")} Z`;
export const R = (x: number, y: number, w: number, h: number, r = 0) =>
  r ? `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} Z` : `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
/** Small solid dot (eyes, noses, seeds). */
export const DOT = (cx: number, cy: number, r = 4.5) => ({ d: C(cx, cy, r), dot: true });

export type Part = string | { d: string; dot?: boolean; color?: string };
export type Step = { say: string; parts: Part[] };
export type DrawingSrc = {
  name: string;
  theme: "animals" | "nature" | "things" | "seasonal";
  title: { "en-GB": string; "en-US"?: string; hi: string };
  shapes: string[];
  symmetric?: boolean;
  /** Colour for the colour reference (by step index, 0-based). */
  colors?: Record<number, string>;
  steps: Step[];
};

const ray = (i: number, n: number, cx: number, cy: number, r1: number, r2: number) => {
  const a = (i * 2 * Math.PI) / n;
  return L(+(cx + r1 * Math.cos(a)).toFixed(1), +(cy + r1 * Math.sin(a)).toFixed(1), +(cx + r2 * Math.cos(a)).toFixed(1), +(cy + r2 * Math.sin(a)).toFixed(1));
};
const ring = (n: number, cx: number, cy: number, d: number, r: number, start = -90) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((start + (i * 360) / n) * Math.PI) / 180;
    return C(+(cx + d * Math.cos(a)).toFixed(1), +(cy + d * Math.sin(a)).toFixed(1), r);
  }).join(" ");

export const DRAWINGS: DrawingSrc[] = [
  // ───────── Animals ─────────
  {
    name: "bird", theme: "animals", title: { "en-GB": "Bird", hi: "चिड़िया" }, shapes: ["oval", "circle", "triangle", "curve"], colors: { 0: "blue", 1: "blue", 2: "orange" },
    steps: [
      { say: "Draw a big oval for the body.", parts: [E(95, 118, 55, 38)] },
      { say: "Add a circle for the head.", parts: [C(146, 78, 25)] },
      { say: "Draw a triangle beak and a dot eye.", parts: [P(169, 70, 192, 79, 169, 88), DOT(151, 72)] },
      { say: "Add a leaf-shaped wing and a triangle tail.", parts: ["M70 108 Q100 152 132 112 Q100 122 70 108 Z", P(41, 112, 12, 92, 16, 134)] },
    ],
  },
  {
    name: "teddy-bear", theme: "animals", title: { "en-GB": "Teddy Bear", hi: "टेडी बियर" }, shapes: ["circle", "oval"], colors: { 0: "brown", 1: "brown", 2: "brown", 3: "brown", 4: "brown" },
    steps: [
      { say: "Draw a big circle for the head.", parts: [C(100, 66, 38)] },
      { say: "Add two small circles for ears.", parts: [C(66, 36, 14), C(134, 36, 14)] },
      { say: "Draw a big oval for the body.", parts: [E(100, 146, 42, 42)] },
      { say: "Add two ovals for arms.", parts: [E(48, 136, 11, 22), E(152, 136, 11, 22)] },
      { say: "Add two circles for feet.", parts: [C(76, 190, 10), C(124, 190, 10)] },
      { say: "Draw the face: an oval nose, dot eyes and a smile.", parts: [E(100, 80, 15, 11), DOT(100, 76, 4), DOT(86, 58), DOT(114, 58), "M94 86 Q100 92 106 86"] },
    ],
  },
  {
    name: "cat", theme: "animals", title: { "en-GB": "Cat", hi: "बिल्ली" }, shapes: ["circle", "triangle", "oval", "line"], colors: { 0: "orange", 1: "orange", 2: "orange" },
    steps: [
      { say: "Draw a big circle for the head.", parts: [C(100, 78, 40)] },
      { say: "Add two triangle ears.", parts: ["M68 54 L70 18 L94 40", "M106 40 L130 18 L132 54"] },
      { say: "Draw an oval body and a curly tail.", parts: [E(100, 154, 36, 36), "M134 168 Q178 160 166 112"] },
      { say: "Add dot eyes, a little nose and whiskers.", parts: [DOT(85, 72), DOT(115, 72), P(95, 86, 105, 86, 100, 93), L(60, 90, 84, 94), L(140, 90, 116, 94)] },
    ],
  },
  {
    name: "dog", theme: "animals", title: { "en-GB": "Dog", hi: "कुत्ता" }, shapes: ["circle", "oval", "line"], colors: { 0: "brown", 1: "brown", 3: "brown" },
    steps: [
      { say: "Draw a circle for the head.", parts: [C(80, 72, 34)] },
      { say: "Add two long floppy ears.", parts: [E(44, 82, 11, 26), E(116, 82, 11, 26)] },
      { say: "Draw an oval snout, a nose and dot eyes.", parts: [E(80, 90, 16, 11), DOT(80, 85, 4.5), DOT(68, 64), DOT(92, 64)] },
      { say: "Draw a long oval for the body.", parts: [E(124, 140, 50, 28)] },
      { say: "Add four legs and a wagging tail.", parts: [L(92, 160, 92, 188), L(110, 166, 110, 190), L(140, 166, 140, 190), L(158, 160, 158, 188), "M172 132 Q192 118 186 98"] },
    ],
  },
  {
    name: "fish", theme: "animals", title: { "en-GB": "Fish", hi: "मछली" }, shapes: ["oval", "triangle", "curve"], symmetric: false, colors: { 0: "orange", 1: "yellow" },
    steps: [
      { say: "Draw a big oval for the body.", parts: [E(92, 100, 60, 38)] },
      { say: "Add a triangle tail.", parts: ["M150 100 L186 70 L186 130 Z"] },
      { say: "Draw a dot eye, a smile and a fin on top.", parts: [DOT(62, 92, 5), "M44 108 Q52 114 60 108", "M80 63 Q96 44 112 64"] },
    ],
  },
  {
    name: "owl", theme: "animals", title: { "en-GB": "Owl", hi: "उल्लू" }, shapes: ["oval", "circle", "triangle", "curve"], symmetric: true, colors: { 0: "brown", 3: "orange" },
    steps: [
      { say: "Draw a tall oval for the body.", parts: [E(100, 110, 55, 70)] },
      { say: "Add two pointy ear tufts.", parts: ["M58 66 L56 34 L78 52", "M122 52 L144 34 L142 66"] },
      { say: "Draw two big circle eyes with dots.", parts: [C(78, 84, 18), C(122, 84, 18), DOT(80, 86, 6), DOT(120, 86, 6)] },
      { say: "Add a little triangle beak.", parts: [P(92, 100, 108, 100, 100, 114)] },
      { say: "Draw curved wings and little feet.", parts: ["M52 104 Q60 152 86 166", "M148 104 Q140 152 114 166", "M84 180 L84 192 M92 180 L92 192 M108 180 L108 192 M116 180 L116 192"] },
    ],
  },
  {
    name: "rabbit", theme: "animals", title: { "en-GB": "Rabbit", hi: "खरगोश" }, shapes: ["circle", "oval"], symmetric: true, colors: { 0: "grey", 1: "grey", 2: "grey" },
    steps: [
      { say: "Draw a circle for the head.", parts: [C(100, 92, 30)] },
      { say: "Add two long oval ears.", parts: [E(86, 38, 10, 28), E(114, 38, 10, 28)] },
      { say: "Draw an oval for the body.", parts: [E(100, 158, 38, 34)] },
      { say: "Draw dot eyes, a nose and whiskers.", parts: [DOT(89, 86), DOT(111, 86), DOT(100, 98, 3.5), L(70, 100, 90, 102), L(130, 100, 110, 102)] },
      { say: "Add round feet and a fluffy tail.", parts: [E(80, 190, 14, 6), E(120, 190, 14, 6), C(140, 168, 9)] },
    ],
  },
  {
    name: "duck", theme: "animals", title: { "en-GB": "Duck", hi: "बत्तख" }, shapes: ["oval", "circle", "curve"], colors: { 0: "yellow", 1: "yellow", 2: "orange" },
    steps: [
      { say: "Draw a wide oval for the body.", parts: [E(92, 136, 62, 36)] },
      { say: "Add a circle for the head.", parts: [C(146, 76, 26)] },
      { say: "Draw a flat oval beak and a dot eye.", parts: [E(180, 82, 14, 7), DOT(150, 70)] },
      { say: "Add a wing shaped like a leaf.", parts: ["M60 124 Q92 162 126 128 Q92 138 60 124 Z"] },
    ],
  },
  {
    name: "turtle", theme: "animals", title: { "en-GB": "Turtle", hi: "कछुआ" }, shapes: ["half circle", "circle", "oval", "line"], colors: { 0: "green", 1: "green", 2: "green" },
    steps: [
      { say: "Draw a big dome for the shell.", parts: ["M36 140 Q100 30 164 140 Z"] },
      { say: "Add a circle for the head.", parts: [C(178, 126, 15)] },
      { say: "Draw four little oval legs.", parts: [E(56, 150, 10, 13), E(86, 152, 10, 12), E(116, 152, 10, 12), E(146, 150, 10, 13)] },
      { say: "Draw a pattern on the shell.", parts: [L(70, 110, 130, 110), L(100, 70, 100, 140), L(70, 110, 60, 140), L(130, 110, 140, 140)] },
      { say: "Add a dot eye and a tiny tail.", parts: [DOT(182, 122, 3.5), L(36, 140, 22, 146)] },
    ],
  },
  {
    name: "butterfly", theme: "animals", title: { "en-GB": "Butterfly", hi: "तितली" }, shapes: ["oval", "curve", "circle"], symmetric: true, colors: { 1: "purple", 2: "purple", 3: "pink" },
    steps: [
      { say: "Draw a thin oval for the body.", parts: [E(100, 104, 8, 48)] },
      { say: "Draw a big wing on the left.", parts: ["M92 84 C70 30 18 30 22 76 C24 104 66 106 92 98"] },
      { say: "Draw the same wing on the right.", parts: ["M108 84 C130 30 182 30 178 76 C176 104 134 106 108 98"] },
      { say: "Add two small wings at the bottom.", parts: ["M92 112 C60 112 40 148 64 160 C80 168 92 140 94 126", "M108 112 C140 112 160 148 136 160 C120 168 108 140 106 126"] },
      { say: "Draw two antennae with dots.", parts: ["M96 58 Q88 36 78 30", "M104 58 Q112 36 122 30", DOT(78, 30, 4), DOT(122, 30, 4)] },
      { say: "Decorate the wings with circles.", parts: [C(52, 70, 10), C(148, 70, 10), C(70, 140, 6), C(130, 140, 6)] },
    ],
  },
  {
    name: "elephant", theme: "animals", title: { "en-GB": "Elephant", hi: "हाथी" }, shapes: ["circle", "oval", "curve", "line"], colors: { 0: "grey", 1: "grey", 2: "grey", 3: "grey" },
    steps: [
      { say: "Draw a circle for the head.", parts: [C(58, 82, 32)] },
      { say: "Add a big round ear.", parts: [E(92, 82, 18, 26)] },
      { say: "Draw a long curly trunk.", parts: ["M40 104 Q30 150 12 150 Q4 148 8 140"] },
      { say: "Draw a big oval body.", parts: [E(140, 120, 50, 36)] },
      { say: "Add two front legs.", parts: [R(100, 146, 16, 36, 4)] },
      { say: "Add two back legs.", parts: [R(160, 146, 16, 36, 4)] },
      { say: "Draw a dot eye and a little tail.", parts: [DOT(56, 74), "M190 112 Q198 124 192 134"] },
    ],
  },
  {
    name: "lion", theme: "animals", title: { "en-GB": "Lion", hi: "शेर" }, shapes: ["circle", "oval", "curve", "line"], colors: { 0: "yellow", 2: "orange", 5: "yellow" },
    steps: [
      { say: "Draw a circle for the face.", parts: [C(80, 80, 34)] },
      { say: "Add two small ears.", parts: [C(54, 52, 9), C(106, 52, 9)] },
      { say: "Draw a wavy mane all around.", parts: [ring(12, 80, 80, 44, 11)] },
      { say: "Draw two dot eyes.", parts: [DOT(68, 74), DOT(92, 74)] },
      { say: "Add a triangle nose and a smile.", parts: [P(74, 86, 86, 86, 80, 94), "M70 100 Q80 108 90 100"] },
      { say: "Draw an oval body with legs.", parts: [E(148, 140, 42, 28), L(122, 160, 122, 188), L(172, 160, 172, 188)] },
      { say: "Add a long tail with a tuft.", parts: ["M190 136 Q198 104 186 92", C(184, 88, 7)] },
    ],
  },
  {
    name: "penguin", theme: "animals", title: { "en-GB": "Penguin", hi: "पेंगुइन" }, shapes: ["oval", "triangle", "curve"], symmetric: true, colors: { 0: "black", 1: "white", 2: "orange", 4: "orange" },
    steps: [
      { say: "Draw a tall oval for the body.", parts: [E(100, 108, 46, 72)] },
      { say: "Draw a smaller oval for the tummy.", parts: [E(100, 124, 30, 52)] },
      { say: "Add dot eyes and a triangle beak.", parts: [DOT(88, 62), DOT(112, 62), P(92, 72, 108, 72, 100, 84)] },
      { say: "Draw a flipper on each side.", parts: ["M56 92 Q30 130 50 150", "M144 92 Q170 130 150 150"] },
      { say: "Add two oval feet.", parts: [E(84, 184, 13, 6), E(116, 184, 13, 6)] },
    ],
  },
  {
    name: "snail", theme: "animals", title: { "en-GB": "Snail", hi: "घोंघा" }, shapes: ["circle", "spiral", "line"], colors: { 0: "orange", 2: "yellow" },
    steps: [
      { say: "Draw a big circle for the shell.", parts: [C(96, 104, 44)] },
      { say: "Draw a spiral inside the shell.", parts: ["M96 104 Q108 98 104 88 Q96 76 82 86 Q68 100 80 118 Q96 136 118 124 Q140 108 128 84"] },
      { say: "Draw the long body and two feelers.", parts: ["M40 150 L160 150 Q180 150 176 128 Q172 112 156 116", "M164 116 L160 92 M172 118 L180 96", DOT(160, 92, 4), DOT(180, 96, 4)] },
    ],
  },
  {
    name: "ladybird", theme: "animals", title: { "en-GB": "Ladybird", "en-US": "Ladybug", hi: "लेडीबग" }, shapes: ["circle", "half circle", "line"], symmetric: true, colors: { 0: "red", 1: "black" },
    steps: [
      { say: "Draw a big circle for the body.", parts: [C(100, 118, 56)] },
      { say: "Add a half circle for the head.", parts: ["M72 70 Q100 30 128 70"] },
      { say: "Draw a line down the middle.", parts: [L(100, 62, 100, 174)] },
      { say: "Add spots on the back.", parts: [DOT(76, 100, 9), DOT(124, 100, 9), DOT(72, 140, 8), DOT(128, 140, 8)] },
    ],
  },
  {
    name: "mouse", theme: "animals", title: { "en-GB": "Mouse", hi: "चूहा" }, shapes: ["teardrop", "circle", "line", "curve"], colors: { 0: "grey", 1: "pink" },
    steps: [
      { say: "Draw a teardrop shape for the body.", parts: ["M36 150 Q40 92 112 102 Q160 110 162 150 Z"] },
      { say: "Add a round ear.", parts: [C(110, 92, 17)] },
      { say: "Draw a dot eye and a dot nose.", parts: [DOT(62, 124), DOT(38, 146, 4)] },
      { say: "Add three whiskers.", parts: [L(42, 138, 16, 128), L(42, 144, 14, 144), L(42, 150, 16, 160)] },
      { say: "Draw a long curly tail.", parts: ["M162 146 Q196 140 186 116 Q178 102 170 114"] },
    ],
  },

  // ───────── Nature ─────────
  {
    name: "sun", theme: "nature", title: { "en-GB": "Sun", hi: "सूरज" }, shapes: ["circle", "line"], symmetric: true, colors: { 0: "yellow", 1: "orange" },
    steps: [
      { say: "Draw a big circle.", parts: [C(100, 100, 44)] },
      { say: "Add straight lines all around for rays.", parts: [Array.from({ length: 10 }, (_, i) => ray(i, 10, 100, 100, 56, 84)).join(" ")] },
      { say: "Draw a happy face.", parts: [DOT(86, 92), DOT(114, 92), "M82 110 Q100 126 118 110"] },
    ],
  },
  {
    name: "flower", theme: "nature", title: { "en-GB": "Flower", hi: "फूल" }, shapes: ["circle", "line", "oval"], colors: { 0: "yellow", 1: "pink", 3: "green" },
    steps: [
      { say: "Draw a small circle in the middle.", parts: [C(100, 66, 16)] },
      { say: "Draw round petals all around it.", parts: [ring(6, 100, 66, 30, 15)] },
      { say: "Draw a long stem.", parts: [L(100, 112, 100, 188)] },
      { say: "Add two leaves.", parts: ["M100 156 Q72 136 62 152 Q78 166 100 156", "M100 140 Q128 120 138 136 Q122 150 100 140"] },
    ],
  },
  {
    name: "tree", theme: "nature", title: { "en-GB": "Tree", hi: "पेड़" }, shapes: ["rectangle", "cloud", "circle"], colors: { 0: "brown", 1: "green", 2: "red" },
    steps: [
      { say: "Draw a tall rectangle for the trunk.", parts: [R(86, 120, 28, 70)] },
      { say: "Draw a big bumpy cloud on top.", parts: ["M86 120 Q40 130 40 100 Q24 70 56 58 Q60 24 100 28 Q140 24 144 58 Q176 70 160 100 Q160 130 114 120"] },
      { say: "Add some round apples.", parts: [C(70, 84, 7), C(110, 62, 7), C(132, 98, 7), C(96, 96, 7)] },
    ],
  },
  {
    name: "cloud-with-rain", theme: "nature", title: { "en-GB": "Cloud with Rain", hi: "बारिश वाला बादल" }, shapes: ["cloud", "line"], colors: { 0: "grey", 1: "blue" },
    steps: [
      { say: "Draw a fluffy cloud with bumps.", parts: ["M40 110 Q20 110 22 90 Q24 70 48 72 Q52 40 86 44 Q104 24 128 40 Q160 36 162 66 Q184 70 180 92 Q178 110 156 110 Z"] },
      { say: "Draw raindrops falling down.", parts: ["M54 130 L48 150 M84 128 L78 148 M114 130 L108 150 M144 128 L138 148 M70 160 L64 180 M128 160 L122 180"] },
      { say: "Give the cloud a smiley face.", parts: [DOT(84, 80), DOT(118, 80), "M88 94 Q101 104 114 94"] },
    ],
  },
  {
    name: "apple", theme: "nature", title: { "en-GB": "Apple", hi: "सेब" }, shapes: ["heart-like curve", "line", "oval"], symmetric: true, colors: { 0: "red", 2: "green" },
    steps: [
      { say: "Draw a big round shape with a dip at the top.", parts: ["M100 58 C76 38 30 46 30 98 C30 146 66 178 100 166 C134 178 170 146 170 98 C170 46 124 38 100 58 Z"] },
      { say: "Add a little stem.", parts: ["M100 58 Q100 40 108 28"] },
      { say: "Draw a leaf.", parts: ["M104 40 Q124 20 144 30 Q126 50 104 40"] },
    ],
  },
  {
    name: "mushroom", theme: "nature", title: { "en-GB": "Mushroom", hi: "मशरूम" }, shapes: ["half circle", "rectangle", "circle"], symmetric: true, colors: { 0: "red", 1: "yellow" },
    steps: [
      { say: "Draw a big dome for the cap.", parts: ["M30 104 Q30 30 100 30 Q170 30 170 104 Z"] },
      { say: "Draw a short fat stem.", parts: ["M78 104 L74 170 Q100 180 126 170 L122 104"] },
      { say: "Add round spots on the cap.", parts: [C(70, 76, 10), C(104, 54, 9), C(136, 80, 10)] },
    ],
  },
  {
    name: "leaf", theme: "nature", title: { "en-GB": "Leaf", hi: "पत्ता" }, shapes: ["oval", "line"], symmetric: true, colors: { 0: "green" },
    steps: [
      { say: "Draw a leaf shape, pointy at both ends.", parts: ["M100 20 Q170 80 100 170 Q30 80 100 20 Z"] },
      { say: "Draw a line down the middle and a stem.", parts: [L(100, 30, 100, 190)] },
      { say: "Add little lines for veins.", parts: ["M100 70 L76 56 M100 70 L124 56 M100 104 L68 88 M100 104 L132 88 M100 136 L78 122 M100 136 L122 122"] },
    ],
  },

  // ───────── Things ─────────
  {
    name: "house", theme: "things", title: { "en-GB": "House", hi: "घर" }, shapes: ["square", "triangle", "rectangle"], symmetric: true, colors: { 0: "yellow", 1: "red", 2: "brown", 3: "blue" },
    steps: [
      { say: "Draw a big square.", parts: [R(46, 90, 108, 96)] },
      { say: "Draw a triangle roof on top.", parts: ["M34 92 L100 30 L166 92 Z"] },
      { say: "Add a door in the middle.", parts: [R(86, 136, 28, 50)] },
      { say: "Draw two square windows.", parts: [R(56, 106, 24, 22), R(120, 106, 24, 22)] },
    ],
  },
  {
    name: "car", theme: "things", title: { "en-GB": "Car", hi: "कार" }, shapes: ["rectangle", "circle"], colors: { 0: "red", 1: "red", 2: "black" },
    steps: [
      { say: "Draw a long rectangle with round corners.", parts: [R(20, 100, 160, 46, 14)] },
      { say: "Draw a smaller shape on top for the roof.", parts: ["M52 100 L72 64 L136 64 L156 100"] },
      { say: "Add two big circle wheels.", parts: [C(58, 150, 18), C(142, 150, 18)] },
      { say: "Draw two windows.", parts: ["M78 96 L88 72 L102 72 L102 96 Z", "M110 96 L110 72 L130 72 L142 96 Z"] },
      { say: "Add lights at the front and back.", parts: [C(170, 116, 5), R(22, 110, 8, 10)] },
    ],
  },
  {
    name: "boat", theme: "things", title: { "en-GB": "Boat", hi: "नाव" }, shapes: ["trapezoid", "triangle", "line"], colors: { 0: "brown", 1: "red" },
    steps: [
      { say: "Draw the boat: a shape wide at the top.", parts: ["M24 120 L176 120 L150 160 L50 160 Z"] },
      { say: "Draw a line for the mast and a triangle sail.", parts: [L(100, 120, 100, 30), "M104 34 L160 108 L104 108 Z"] },
      { say: "Add wavy water.", parts: ["M10 176 Q30 164 50 176 Q70 188 90 176 Q110 164 130 176 Q150 188 170 176 Q186 166 196 172"] },
    ],
  },
  {
    name: "rocket", theme: "things", title: { "en-GB": "Rocket", hi: "रॉकेट" }, shapes: ["rectangle", "triangle", "circle"], symmetric: true, colors: { 0: "grey", 1: "red", 2: "red", 4: "orange" },
    steps: [
      { say: "Draw a tall rectangle for the body.", parts: [R(76, 60, 48, 96, 8)] },
      { say: "Add a pointy triangle nose.", parts: ["M76 62 Q100 10 124 62"] },
      { say: "Draw a fin on each side.", parts: ["M76 120 L52 162 L76 150", "M124 120 L148 162 L124 150"] },
      { say: "Draw a round window.", parts: [C(100, 92, 13)] },
      { say: "Add fire at the bottom.", parts: ["M84 158 Q88 186 100 196 Q112 186 116 158"] },
    ],
  },
  {
    name: "train", theme: "things", title: { "en-GB": "Train", hi: "रेलगाड़ी" }, shapes: ["rectangle", "circle", "cloud", "line"], colors: { 0: "blue", 1: "red", 2: "black", 3: "black" },
    steps: [
      { say: "Draw a tall rectangle for the cab.", parts: [R(110, 60, 60, 88)] },
      { say: "Draw a long rectangle for the engine.", parts: [R(30, 100, 80, 48)] },
      { say: "Add a chimney on top.", parts: [R(46, 74, 18, 26)] },
      { say: "Draw three round wheels.", parts: [C(56, 160, 14), C(100, 160, 14), C(144, 160, 14)] },
      { say: "Draw a window in the cab.", parts: [R(124, 74, 32, 26)] },
      { say: "Add puffs of smoke.", parts: [C(58, 58, 9), C(76, 42, 11), C(98, 30, 13)] },
      { say: "Draw the track under the wheels.", parts: [L(14, 176, 190, 176)] },
    ],
  },
  {
    name: "balloon", theme: "things", title: { "en-GB": "Balloon", hi: "गुब्बारा" }, shapes: ["oval", "triangle", "curve"], colors: { 0: "red" },
    steps: [
      { say: "Draw a big oval balloon.", parts: [E(100, 78, 46, 56)] },
      { say: "Add a tiny triangle knot.", parts: [P(94, 140, 106, 140, 100, 132)] },
      { say: "Draw a wiggly string.", parts: ["M100 140 Q88 156 100 170 Q112 184 100 196"] },
    ],
  },
  {
    name: "umbrella", theme: "things", title: { "en-GB": "Umbrella", hi: "छाता" }, shapes: ["half circle", "curve", "line"], symmetric: false, colors: { 0: "blue" },
    steps: [
      { say: "Draw a big half circle.", parts: ["M24 100 Q24 30 100 30 Q176 30 176 100"] },
      { say: "Draw bumpy curves along the bottom.", parts: ["M24 100 Q43 86 62 100 Q81 86 100 100 Q119 86 138 100 Q157 86 176 100"] },
      { say: "Draw a long handle with a hook.", parts: ["M100 96 L100 168 Q100 186 84 184 Q72 182 74 170"] },
      { say: "Add lines on the umbrella.", parts: ["M100 30 Q80 60 62 100 M100 30 Q120 60 138 100"] },
    ],
  },
  {
    name: "cup", theme: "things", title: { "en-GB": "Cup", hi: "कप" }, shapes: ["trapezoid", "curve"], colors: { 0: "blue" },
    steps: [
      { say: "Draw a cup shape: wide at the top, narrow at the bottom.", parts: ["M44 76 L156 76 L140 170 L60 170 Z"] },
      { say: "Add a round handle.", parts: ["M152 96 Q186 96 182 124 Q178 148 144 146"] },
      { say: "Draw wiggly steam lines.", parts: ["M76 60 Q68 46 78 34 Q88 22 80 10 M104 60 Q96 46 106 34 Q116 22 108 10 M132 60 Q124 46 134 34 Q144 22 136 10"] },
    ],
  },

  // ───────── Seasonal ─────────
  {
    name: "snowman", theme: "seasonal", title: { "en-GB": "Snowman", hi: "स्नोमैन" }, shapes: ["circle", "rectangle", "line"], colors: { 2: "black" },
    steps: [
      { say: "Draw a big circle for the bottom.", parts: [C(100, 146, 44)] },
      { say: "Draw a smaller circle on top for the head.", parts: [C(100, 72, 30)] },
      { say: "Add a hat and stick arms.", parts: ["M68 46 L132 46 M80 46 L80 12 L120 12 L120 46", "M58 130 L24 104 M142 130 L176 104"] },
      { say: "Draw a face and buttons.", parts: [DOT(90, 66), DOT(110, 66), "M100 74 L118 78 L100 82", DOT(100, 130, 4.5), DOT(100, 152, 4.5)] },
    ],
  },
  {
    name: "christmas-tree", theme: "seasonal", title: { "en-GB": "Christmas Tree", hi: "क्रिसमस ट्री" }, shapes: ["triangle", "rectangle", "star", "circle"], symmetric: true, colors: { 0: "green", 1: "green", 2: "green", 3: "brown" },
    steps: [
      { say: "Draw a small triangle at the top.", parts: ["M100 26 L136 76 L64 76 Z"] },
      { say: "Draw a bigger triangle under it.", parts: ["M78 76 L50 122 L150 122 L122 76"] },
      { say: "Draw the biggest triangle at the bottom.", parts: ["M64 122 L32 170 L168 170 L136 122"] },
      { say: "Add a square trunk.", parts: [R(88, 170, 24, 22)] },
      { say: "Put a star on top and round baubles.", parts: ["M100 6 L104 18 L116 18 L106 26 L110 38 L100 30 L90 38 L94 26 L84 18 L96 18 Z", C(84, 104, 6), C(118, 96, 6), C(70, 152, 6), C(130, 150, 6)] },
    ],
  },
  {
    name: "pumpkin", theme: "seasonal", title: { "en-GB": "Pumpkin", hi: "कद्दू" }, shapes: ["oval", "rectangle", "curve"], symmetric: true, colors: { 0: "orange", 1: "orange", 2: "green" },
    steps: [
      { say: "Draw an oval in the middle.", parts: [E(100, 118, 30, 54)] },
      { say: "Draw a bigger curve on each side.", parts: ["M96 66 Q34 64 30 118 Q34 170 96 170", "M104 66 Q166 64 170 118 Q166 170 104 170"] },
      { say: "Add a stem and a curly leaf.", parts: [R(94, 44, 12, 22, 3), "M106 54 Q130 36 140 52"] },
    ],
  },
  {
    name: "diya", theme: "seasonal", title: { "en-GB": "Diya", hi: "दीया" }, shapes: ["half circle", "teardrop", "circle"], symmetric: true, colors: { 0: "orange", 1: "yellow" },
    steps: [
      { say: "Draw a bowl shape, like a smile with a lid.", parts: ["M30 110 Q100 196 170 110 Z"] },
      { say: "Draw a flame like a teardrop on top.", parts: ["M100 104 Q78 82 100 40 Q122 82 100 104 Z"] },
      { say: "Decorate the diya with dots.", parts: [DOT(64, 126, 4), DOT(82, 136, 4), DOT(100, 140, 4), DOT(118, 136, 4), DOT(136, 126, 4)] },
    ],
  },
  {
    name: "kite", theme: "seasonal", title: { "en-GB": "Kite", hi: "पतंग" }, shapes: ["diamond", "line", "triangle"], symmetric: true, colors: { 0: "red" },
    steps: [
      { say: "Draw a big diamond.", parts: ["M100 14 L150 70 L100 140 L50 70 Z"] },
      { say: "Draw a cross inside.", parts: [L(100, 14, 100, 140), L(50, 70, 150, 70)] },
      { say: "Draw a long wiggly tail.", parts: ["M100 140 Q86 156 100 168 Q114 180 100 196"] },
      { say: "Add little bows to the tail.", parts: ["M88 150 L100 156 L88 162 Z M112 150 L100 156 L112 162 Z", "M88 178 L100 184 L88 190 Z M112 178 L100 184 L112 190 Z"] },
    ],
  },
  {
    name: "star", theme: "seasonal", title: { "en-GB": "Star", hi: "तारा" }, shapes: ["line"], symmetric: true, colors: { 0: "yellow" },
    steps: [
      { say: "Draw a big upside-down V.", parts: ["M40 180 L100 20 L160 180"] },
      { say: "Draw a line straight across.", parts: [L(24, 80, 176, 80)] },
      { say: "Join the ends to close the star.", parts: ["M24 80 L160 180 M176 80 L40 180"] },
    ],
  },
  {
    name: "heart", theme: "seasonal", title: { "en-GB": "Heart", hi: "दिल" }, shapes: ["curve"], symmetric: true, colors: { 0: "red", 1: "red" },
    steps: [
      { say: "Draw a bump going down to a point.", parts: ["M100 60 C80 20 20 30 24 80 C28 120 70 140 100 176"] },
      { say: "Draw the same bump on the other side.", parts: ["M100 60 C120 20 180 30 176 80 C172 120 130 140 100 176"] },
      { say: "Give your heart a happy face.", parts: [DOT(78, 86), DOT(122, 86), "M84 108 Q100 122 116 108"] },
    ],
  },
  {
    name: "ice-cream", theme: "seasonal", title: { "en-GB": "Ice Cream", hi: "आइसक्रीम" }, shapes: ["triangle", "circle", "line"], symmetric: true, colors: { 0: "brown", 1: "pink", 2: "red" },
    steps: [
      { say: "Draw an upside-down triangle for the cone.", parts: ["M58 96 L142 96 L100 192 Z"] },
      { say: "Draw a big round scoop on top.", parts: ["M58 98 Q48 40 100 34 Q152 40 142 98"] },
      { say: "Add a cherry on top.", parts: [C(104, 26, 9), "M104 18 Q110 6 120 4"] },
      { say: "Draw criss-cross lines on the cone.", parts: ["M66 110 L110 150 M90 100 L124 128 M134 110 L90 150 M110 100 L76 128"] },
    ],
  },
  {
    name: "cake", theme: "seasonal", title: { "en-GB": "Cake", hi: "केक" }, shapes: ["rectangle", "curve", "line"], symmetric: true, colors: { 0: "pink", 1: "pink", 2: "white", 3: "blue", 4: "orange" },
    steps: [
      { say: "Draw a wide rectangle for the bottom layer.", parts: [R(30, 132, 140, 50)] },
      { say: "Draw a smaller rectangle on top.", parts: [R(50, 92, 100, 40)] },
      { say: "Add wavy icing.", parts: ["M50 104 Q62 116 75 104 Q88 116 100 104 Q112 116 125 104 Q138 116 150 104"] },
      { say: "Draw three candles.", parts: [R(68, 62, 10, 30), R(95, 62, 10, 30), R(122, 62, 10, 30)] },
      { say: "Add little flames.", parts: ["M73 60 Q66 48 73 38 Q80 48 73 60 Z", "M100 60 Q93 48 100 38 Q107 48 100 60 Z", "M127 60 Q120 48 127 38 Q134 48 127 60 Z"] },
    ],
  },
];
