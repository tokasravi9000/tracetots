import "server-only";
import { generatorFor } from "@/lib/generators";
import type { GenerateInput } from "@/lib/generators/types";
import type { RegionCode } from "@/config/regions";

/**
 * Workbooks: multi-page PDFs built from generator pages, with a cover (space for the
 * child's name), parent guide, contents, "I did it!" tracker and a certificate.
 * `pages` is the TOTAL page count; activities fill what the 5 extra pages leave.
 * Built by `npm run workbooks:build` (src/lib/workbooks/build.ts).
 */
export type PageRef = { section: string; input: GenerateInput };
export type WorkbookDef = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  ages: string;
  levels: string[];
  pages: number;
  /** Only shown in these regions (e.g. Hindi + fine motor for India). */
  regions?: RegionCode[];
  language: "en" | "hi";
  tips: string[];
  /** Picks the activity pages, in order. */
  activities: () => PageRef[];
  /** Seasonal books: shown on /workbooks only inside these windows ("MM-DD"), per region. */
  season?: { name: string; windows: { regions: RegionCode[]; from: string; to: string }[] };
};

const FRAME_PAGES = 5; // cover, parent guide, contents, tracker, certificate

/** `n` combos of a section matching `test`, spread evenly over what's available. */
export function pick(section: string, n: number, test: (i: GenerateInput) => boolean = () => true): PageRef[] {
  const gen = generatorFor(section);
  if (!gen) throw new Error(`Unknown section ${section}`);
  const all = gen.combos().filter(test);
  if (all.length < n) throw new Error(`${section}: only ${all.length} pages match, need ${n}`);
  const step = all.length / n;
  return Array.from({ length: n }, (_, i) => ({ section, input: all[Math.floor(i * step)]! }));
}

const cut = (variant: string, n: number, age?: string) => pick("scissor-cutting", n, (i) => i.variant === variant && (!age || i.ageGroup === age));

export const SAFETY_TIPS = [
  "Use child-safe scissors (rounded tips) and stay close while your child cuts.",
  "Show how to hold the scissors: thumb on top, “thumbs up”. The other hand turns the paper.",
];
export const DAILY_TIP = "5 to 10 minutes a day is plenty. Stop while it is still fun, and praise the trying, not the result.";

export const WORKBOOKS: WorkbookDef[] = [
  {
    slug: "scissor-skills-workbook",
    title: "Scissor Cutting Skills",
    subtitle: "From first snips to cutting out pictures",
    description: "30 pages that build scissor skills step by step: fringe snips, straight lines, zigzags, waves, spirals, shapes and pictures (levels A to G).",
    ages: "3–6",
    levels: ["A Fringe", "B Straight", "C Zigzag", "D Wavy", "E Spirals", "F Shapes", "G Pictures"],
    pages: 30,
    language: "en",
    tips: [...SAFETY_TIPS, "Go in order: each level adds one new skill. Repeat a level if it feels hard.", DAILY_TIP],
    activities: () => [...cut("fringe", 3, "3-4"), ...cut("straight", 4), ...cut("zigzag", 4), ...cut("wavy", 4), ...cut("spiral", 3), ...cut("shapes", 4), ...cut("pictures", 3)],
  },
  {
    slug: "cut-and-paste-workbook",
    title: "Cut and Paste",
    subtitle: "Cut, sort, match and glue",
    description: "24 pages of cut-and-paste fun: sort by group, size and colour, match the shadows, and put picture stories in order.",
    ages: "4–6",
    levels: ["Sort", "Match shadows", "Put in order"],
    pages: 24,
    language: "en",
    tips: [...SAFETY_TIPS, "A glue stick is easiest. Cut out all the pictures first, then talk about where each one goes.", DAILY_TIP],
    activities: () => [
      ...pick("cut-and-paste", 5, (i) => i.variant === "sort-category"),
      ...pick("cut-and-paste", 3, (i) => i.variant === "sort-size"),
      ...pick("cut-and-paste", 3, (i) => i.variant === "sort-colour"),
      ...pick("cut-and-paste", 4, (i) => i.variant === "shadows"),
      ...pick("cut-and-paste", 4, (i) => i.variant === "story"),
    ],
  },
  {
    slug: "fine-motor-starter-workbook",
    title: "Fine Motor Skills Starter",
    subtitle: "Cutting, colouring, dot markers and playdough",
    description: "30 pages to strengthen little hands: first cutting lines, colouring inside thick lines, dot-marker pages and playdough mats.",
    ages: "3–5",
    levels: ["Cutting", "Colouring in", "Dot markers", "Playdough"],
    pages: 30,
    language: "en",
    tips: [...SAFETY_TIPS, "Slide playdough mats into a plastic sleeve so they last.", "No dot markers? Use stickers, a cotton bud dipped in paint, or a fingertip.", DAILY_TIP],
    activities: () => {
      const a = [...cut("fringe", 2, "3-4"), ...cut("straight", 2, "3-4"), ...cut("zigzag", 2, "3-4")];
      const b = pick("colour-within-lines", 6, (i) => i.ageGroup === "3-4");
      const c = pick("dot-marker", 7);
      const d = pick("playdough-mats", 6);
      // Mix them so every few pages is a different activity.
      const out: PageRef[] = [];
      for (let i = 0; out.length < 25; i++) for (const list of [a, b, c, d]) if (list[i] && out.length < 25) out.push(list[i]!);
      return out;
    },
  },
  {
    slug: "pre-writing-cutting-workbook",
    title: "Pre-Writing + Cutting",
    subtitle: "Pencil lines and scissor lines",
    description: "20 pages pairing pencil-control lines with the same lines to cut: straight, zigzag, wavy and curves.",
    ages: "3–5",
    levels: ["Straight", "Zigzag", "Wavy", "Spirals"],
    pages: 20,
    language: "en",
    tips: [...SAFETY_TIPS, "Trace the line with a finger first, then a pencil, then cut it.", DAILY_TIP],
    activities: () => {
      const pairs: [string, string][] = [["straight", "straight"], ["zigzag", "zigzag"], ["wave", "wavy"], ["humps", "wavy"], ["loops", "spiral"]];
      return pairs.flatMap(([pw, c]) => [...pick("pre-writing", 2, (i) => i.variant === pw && i.difficulty !== "HARD"), ...cut(c, 1, c === "spiral" ? "4-5" : undefined)]).slice(0, 15);
    },
  },
  {
    slug: "hindi-fine-motor-workbook",
    title: "Hindi + Fine Motor",
    subtitle: "स्वर tracing, cutting and colouring",
    description: "24 pages for India: Hindi swar tracing (अ to अः) mixed with cutting, dot-marker and colouring pages.",
    ages: "3–5",
    levels: ["स्वर", "Cutting", "Dot markers", "Colouring in"],
    pages: 24,
    regions: ["in"],
    language: "hi",
    tips: [...SAFETY_TIPS, "Say each Hindi letter aloud as your child traces it.", DAILY_TIP],
    activities: () => {
      const swar = pick("hindi-swar", 9, (i) => i.ageGroup === "3-4");
      const rest = [...cut("fringe", 2, "3-4"), ...cut("straight", 2, "3-4"), ...pick("dot-marker", 2, (i) => i.variant === "shapes"), ...pick("colour-within-lines", 4, (i) => i.ageGroup === "3-4")];
      const out: PageRef[] = [];
      for (let i = 0; i < 10; i++) {
        if (swar[i]) out.push(swar[i]!);
        if (rest[i]) out.push(rest[i]!);
      }
      return out.slice(0, 19);
    },
  },
];

// ───────── How to Draw books ─────────

export const DRAW_TIP = "Say each step out loud and let your child draw it. It's fine if it looks different: praise the try!";
function drawRefs(slug: string, formats: string[]): PageRef[] {
  const gen = generatorFor("how-to-draw")!;
  const combos = gen.combos().filter((c) => c.theme === slug);
  return formats.flatMap((f) => combos.filter((c) => c.variant === f).map((input) => ({ section: "how-to-draw", input })));
}
const drawingBook = (o: Omit<WorkbookDef, "language" | "tips" | "levels"> & { levels?: string[] }): WorkbookDef => ({
  language: "en",
  levels: o.levels ?? ["Steps", "Practice", "Trace and draw"],
  tips: [DRAW_TIP, "Draw together: you do one step on your paper, your child copies it.", DAILY_TIP],
  ...o,
});
const ANIMALS = ["bird", "cat", "fish", "duck", "ladybird", "snail", "teddy-bear", "dog", "owl", "rabbit", "turtle", "butterfly", "penguin", "mouse", "elephant", "lion"];
const NORTH: RegionCode[] = ["uk", "us", "eu"];

WORKBOOKS.push(
  drawingBook({
    slug: "how-to-draw-animals",
    title: "How to Draw Animals",
    subtitle: "16 animals from simple shapes",
    description: "30 pages: step-by-step pages for 16 friendly animals, from an easy bird to a lion, plus practice pages to draw them yourself.",
    ages: "3–6",
    pages: 30,
    activities: () => [...ANIMALS.flatMap((a) => drawRefs(a, ["steps"])), ...ANIMALS.slice(0, 9).flatMap((a) => drawRefs(a, ["steps-practice"]))].slice(0, 25),
  }),
  drawingBook({
    slug: "my-first-drawing-book",
    title: "My First Drawing Book",
    subtitle: "Easy shapes, easy pictures",
    description: "24 pages for little ones (ages 3–4): easy 3- and 4-step drawings, each with a trace-and-draw page.",
    ages: "3–4",
    levels: ["Easy steps", "Trace and draw"],
    pages: 24,
    activities: () => ["sun", "balloon", "apple", "fish", "heart", "house", "flower", "snail", "cup", "boat"].flatMap((d) => drawRefs(d, ["steps", "trace-draw"])).slice(0, 19),
  }),
  drawingBook({
    slug: "how-to-draw-things-that-go",
    title: "How to Draw Things That Go",
    subtitle: "Cars, boats, rockets and trains",
    description: "20 pages of vehicles to draw step by step, trace, copy on a grid and colour.",
    ages: "4–6",
    levels: ["Steps", "Practice", "Grid drawing", "Colour"],
    pages: 20,
    activities: () => ["car", "boat", "rocket", "train"].flatMap((d) => drawRefs(d, ["steps", "steps-practice", "trace-draw", "grid", "symmetry", "colour"])).slice(0, 15),
  }),
  drawingBook({
    slug: "christmas-drawing-book",
    title: "Christmas Drawing Book",
    subtitle: "Trees, snowmen and stars",
    description: "A 12-page mini book: draw a Christmas tree, a snowman and a star step by step.",
    ages: "3–6",
    pages: 12,
    season: { name: "Christmas", windows: [{ regions: ["uk", "us", "eu", "in"], from: "11-01", to: "12-31" }] },
    activities: () => [...drawRefs("christmas-tree", ["steps", "trace-draw", "colour"]), ...drawRefs("snowman", ["steps", "colour"]), ...drawRefs("star", ["steps", "trace-draw"])].slice(0, 7),
  }),
  drawingBook({
    slug: "diwali-drawing-book",
    title: "Diwali Drawing Book",
    subtitle: "Diyas, stars and lights",
    description: "A 12-page mini book: draw a diya, a star, a house for the lights and a flower.",
    ages: "3–5",
    pages: 12,
    season: { name: "Diwali", windows: [{ regions: ["in", "uk"], from: "09-20", to: "11-20" }] },
    activities: () => [...drawRefs("diya", ["steps", "trace-draw", "colour"]), ...drawRefs("star", ["steps"]), ...drawRefs("house", ["steps", "colour"]), ...drawRefs("flower", ["steps"])].slice(0, 7),
  }),
  drawingBook({
    slug: "autumn-halloween-drawing-book",
    title: "Autumn Drawing Book",
    subtitle: "Pumpkins, leaves, owls and mushrooms",
    description: "A 12-page mini book for autumn and Halloween: draw a pumpkin, a leaf, an owl and a mushroom.",
    ages: "3–6",
    pages: 12,
    season: { name: "Autumn and Halloween", windows: [{ regions: NORTH, from: "09-01", to: "11-05" }] },
    activities: () => [...drawRefs("pumpkin", ["steps", "colour"]), ...drawRefs("leaf", ["steps", "trace-draw"]), ...drawRefs("owl", ["steps"]), ...drawRefs("mushroom", ["steps", "colour"])].slice(0, 7),
  }),
  drawingBook({
    slug: "summer-drawing-book",
    title: "Summer Drawing Book",
    subtitle: "Sun, ice cream, boats and kites",
    description: "A 12-page mini book for sunny days: draw the sun, an ice cream, a boat and a kite.",
    ages: "3–6",
    pages: 12,
    season: { name: "Summer", windows: [{ regions: NORTH, from: "06-01", to: "08-31" }, { regions: ["in"], from: "04-01", to: "06-15" }] },
    activities: () => [...drawRefs("sun", ["steps", "colour"]), ...drawRefs("ice-cream", ["steps", "trace-draw"]), ...drawRefs("boat", ["steps"]), ...drawRefs("kite", ["steps", "colour"])].slice(0, 7),
  }),
);

/** Is a seasonal book in season for this region today? Non-seasonal books always are. */
export function inSeason(w: { season?: WorkbookDef["season"] | null }, region: RegionCode, today = new Date()) {
  if (!w.season) return true;
  const md = today.toISOString().slice(5, 10);
  return w.season.windows.some((x) => x.regions.includes(region) && (x.from <= x.to ? md >= x.from && md <= x.to : md >= x.from || md <= x.to));
}

export const activityCount = (w: WorkbookDef) => w.pages - FRAME_PAGES;
export const workbookBySlug = (slug: string) => WORKBOOKS.find((w) => w.slug === slug);
