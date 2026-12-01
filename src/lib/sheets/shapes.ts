/**
 * Simple line pictures for counting and colouring sheets.
 * Each shape is drawn in a 100 × 100 box. Client-safe.
 */

const circle = (cx: number, cy: number, r: number) =>
  `M${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} Z`;

function starPath(cx = 50, cy = 53, outer = 47, inner = 20) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

function sunRays(cx = 50, cy = 50, from = 31, to = 46, count = 8) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count;
    d += `M${(cx + from * Math.cos(a)).toFixed(2)} ${(cy + from * Math.sin(a)).toFixed(2)} L${(cx + to * Math.cos(a)).toFixed(2)} ${(cy + to * Math.sin(a)).toFixed(2)} `;
  }
  return d.trim();
}

function petals(cx = 50, cy = 38, distance = 23, r = 10.5, count = 6) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    d += circle(cx + distance * Math.cos(a), cy + distance * Math.sin(a), r) + " ";
  }
  return d.trim();
}

export type Shape = {
  /** Outline path. */
  d: string;
  /** Small solid details (eyes, seeds). */
  fill?: string;
  label: string;
  plural: string;
};

export const SHAPES = {
  star: { d: starPath(), label: "star", plural: "stars" },
  apple: {
    d: "M50 30 C35 18 8 22 8 52 C8 80 30 97 50 89 C70 97 92 80 92 52 C92 22 65 18 50 30 Z M50 30 C50 20 52 12 57 5 M55 18 C62 6 78 5 83 11 C75 20 62 22 55 18 Z",
    label: "apple",
    plural: "apples",
  },
  fish: {
    d: "M8 50 C28 18 66 18 80 50 C66 82 28 82 8 50 Z M80 50 L97 32 L97 68 Z M48 30 C54 42 54 58 48 70",
    fill: circle(26, 45, 4),
    label: "fish",
    plural: "fish",
  },
  ball: {
    d: `${circle(50, 50, 44)} M50 6 C30 30 30 70 50 94 M50 6 C70 30 70 70 50 94 M7 42 C35 52 65 52 93 42`,
    label: "ball",
    plural: "balls",
  },
  heart: {
    d: "M50 91 C20 70 3 52 9 30 C15 9 42 8 50 30 C58 8 85 9 91 30 C97 52 80 70 50 91 Z",
    label: "heart",
    plural: "hearts",
  },
  flower: {
    d: `${petals()} ${circle(50, 38, 11)} M50 72 L50 98 M50 84 C42 70 28 70 24 74 C30 84 42 88 50 84 Z`,
    label: "flower",
    plural: "flowers",
  },
  sun: { d: `${circle(50, 50, 24)} ${sunRays()}`, label: "sun", plural: "suns" },
  cat: {
    d: `${circle(50, 58, 33)} M24 38 L24 8 L44 27 M76 38 L76 8 L56 27 M50 63 L44 58 L56 58 Z M50 63 L50 70 M50 70 C46 75 40 75 37 71 M50 70 C54 75 60 75 63 71 M10 58 L30 62 M10 70 L30 67 M90 58 L70 62 M90 70 L70 67`,
    fill: `${circle(38, 50, 4)} ${circle(62, 50, 4)}`,
    label: "cat",
    plural: "cats",
  },
  duck: {
    d: "M14 62 C14 84 82 88 90 62 C82 58 72 60 66 56 C72 44 66 26 50 26 C34 26 30 44 38 54 C28 54 18 56 14 62 Z M36 38 L20 43 L36 48 M48 66 C56 76 70 74 76 64",
    fill: circle(47, 37, 3.5),
    label: "duck",
    plural: "ducks",
  },
  butterfly: {
    d: "M50 40 C30 8 2 18 10 42 C16 58 40 54 50 48 Z M50 40 C70 8 98 18 90 42 C84 58 60 54 50 48 Z M50 52 C30 56 18 82 32 86 C44 88 50 72 50 60 Z M50 52 C70 56 82 82 68 86 C56 88 50 72 50 60 Z M50 34 L50 78 M50 34 C46 22 42 16 36 12 M50 34 C54 22 58 16 64 12",
    label: "butterfly",
    plural: "butterflies",
  },
  car: {
    d: `M6 66 L6 50 L22 47 L34 30 L68 30 L80 47 L94 51 L94 66 Z M38 35 L50 35 L50 47 L28 47 Z M56 35 L66 35 L74 47 L56 47 Z ${circle(27, 70, 11)} ${circle(73, 70, 11)}`,
    label: "car",
    plural: "cars",
  },
  house: {
    d: "M8 50 L50 12 L92 50 M18 42 L18 92 L82 92 L82 42 M42 92 L42 66 L58 66 L58 92 M24 54 L36 54 L36 66 L24 66 Z M64 54 L76 54 L76 66 L64 66 Z",
    label: "house",
    plural: "houses",
  },
  tree: {
    d: "M44 94 L44 66 L56 66 L56 94 Z M30 66 C12 66 10 44 25 39 C22 20 44 10 54 22 C66 8 90 18 82 38 C96 44 90 66 72 66 Z",
    label: "tree",
    plural: "trees",
  },
  circle: { d: circle(50, 50, 44), label: "circle", plural: "circles" },
  square: { d: "M8 8 L92 8 L92 92 L8 92 Z", label: "square", plural: "squares" },
  triangle: { d: "M50 6 L95 90 L5 90 Z", label: "triangle", plural: "triangles" },
  diamond: { d: "M50 4 L90 50 L50 96 L10 50 Z", label: "diamond", plural: "diamonds" },
  rectangle: { d: "M4 24 L96 24 L96 76 L4 76 Z", label: "rectangle", plural: "rectangles" },
  oval: { d: "M94 50 A44 30 0 1 1 6 50 A44 30 0 1 1 94 50 Z", label: "oval", plural: "ovals" },
} satisfies Record<string, Shape>;

export type ShapeName = keyof typeof SHAPES;

/** Dashed tracing version of the sun's rays (body solid), used on "trace and colour" sheets. */
export const SUN_RAYS = sunRays(50, 50, 31, 46, 12);
export const SUN_BODY = circle(50, 50, 24);

/** Pictures grouped by theme, for counting sheets and the sheet makers. */
export const THEMES = {
  fruits: { label: "Fruit", shapes: ["apple"] },
  animals: { label: "Animals", shapes: ["cat", "fish", "duck", "butterfly"] },
  vehicles: { label: "Vehicles", shapes: ["car"] },
  nature: { label: "Nature", shapes: ["sun", "flower", "tree", "star"] },
  things: { label: "Toys & things", shapes: ["ball", "house", "heart"] },
} as const satisfies Record<string, { label: string; shapes: ShapeName[] }>;

/** Pictures offered in the counting sheet maker. */
export const COUNTING_PICTURES: ShapeName[] = [
  "apple",
  "star",
  "fish",
  "duck",
  "cat",
  "butterfly",
  "car",
  "ball",
  "flower",
  "heart",
];
