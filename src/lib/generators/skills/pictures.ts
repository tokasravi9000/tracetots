import "server-only";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import { circlePath as c, ellipsePath as e, polyPath as poly, roundRectPath as rr, place } from "./kit";

/**
 * Original line pictures for sequencing, feelings and life-skills sheets. Each is drawn
 * in a 100 × 100 box with thick, simple lines: friendly, no shading, no tiny details.
 * Licence: CC0-1.0, drawn for TraceTots (listed in docs/seed/project/skill-sections.md).
 */
export type Pic = { d: string; fill?: string };

export function drawPic(doc: SheetDoc, pic: Pic, x: number, y: number, size: number, width = Math.max(1.6, size * 0.03)) {
  doc.items.push({ type: "path", d: place(pic.d, x, y, size), x: 0, y: 0, scale: 1, stroke: INK.outline, width, fill: undefined });
  if (pic.fill) doc.items.push({ type: "path", d: place(pic.fill, x, y, size), x: 0, y: 0, scale: 1, fill: INK.outline });
}

const eyes = (y = 42, dx = 14, r = 4) => `${c(50 - dx, y, r)} ${c(50 + dx, y, r)}`;
const head = c(50, 50, 44);

// ───────── Feelings (positive, simple faces) ─────────

export const FEELINGS: { key: string; word: string; prompt: string; pic: Pic }[] = [
  { key: "happy", word: "happy", prompt: "I feel happy when I play with my friends.", pic: { d: `${head} M30 60 C38 74 62 74 70 60`, fill: eyes() } },
  { key: "sad", word: "sad", prompt: "When I feel sad, a hug can help.", pic: { d: `${head} M32 72 C40 62 60 62 68 72 M34 30 L44 34 M66 30 L56 34`, fill: `${eyes(44)} ${e(33, 56, 2.5, 4)}` } },
  { key: "angry", word: "angry", prompt: "When I feel angry, I take three big breaths.", pic: { d: `${head} M32 70 L68 70 M28 28 L44 36 M72 28 L56 36`, fill: eyes(45) } },
  { key: "surprised", word: "surprised", prompt: "Wow! A surprise!", pic: { d: `${head} ${e(50, 68, 9, 11)} M30 26 C36 20 42 20 46 24 M54 24 C58 20 64 20 70 26`, fill: eyes(42, 14, 5) } },
  { key: "scared", word: "scared", prompt: "When I feel scared, I tell a grown-up.", pic: { d: `${head} M32 70 L38 66 L44 70 L50 66 L56 70 L62 66 L68 70 M30 30 L44 26 M70 30 L56 26`, fill: eyes(42, 14, 5) } },
  { key: "sleepy", word: "sleepy", prompt: "When I feel sleepy, it's time to rest.", pic: { d: `${head} M30 44 C34 48 40 48 44 44 M56 44 C60 48 66 48 70 44 ${e(50, 68, 6, 5)} M74 14 L84 14 L74 24 L84 24` } },
  { key: "proud", word: "proud", prompt: "I feel proud when I try something hard.", pic: { d: `${head} M30 58 C38 76 62 76 70 58 Z M30 32 L42 30 M58 30 L70 32`, fill: eyes(42) } },
  { key: "calm", word: "calm", prompt: "I feel calm when I listen to quiet music.", pic: { d: `${head} M30 42 C34 38 40 38 44 42 M56 42 C60 38 66 38 70 42 M38 64 C44 70 56 70 62 64` } },
];

// ───────── Story sequences (first → next → last) ─────────

const soil = "M6 88 L94 88";
const flower = (y: number, s = 1) => `${c(50, y, 7 * s)} ${[0, 72, 144, 216, 288].map((a) => c(50 + 15 * s * Math.cos((a * Math.PI) / 180), y + 15 * s * Math.sin((a * Math.PI) / 180), 8 * s)).join(" ")}`;
const apple = "M50 30 C35 18 10 22 10 52 C10 80 30 96 50 88 C70 96 90 80 90 52 C90 22 65 18 50 30 Z M50 30 C50 22 52 14 56 8";
const block = (x: number, y: number) => rr(x, y, 34, 18, 3);

export const SEQUENCES: { key: string; title: string; steps: { pic: Pic; caption: string }[] }[] = [
  {
    key: "plant",
    title: "A seed grows",
    steps: [
      { caption: "Plant a seed.", pic: { d: `${soil} M38 88 C38 70 62 70 62 88`, fill: e(50, 82, 6, 4) } },
      { caption: "A little shoot comes up.", pic: { d: `${soil} M50 88 L50 62 M50 70 C40 62 34 64 30 70 C38 74 44 72 50 70` } },
      { caption: "Leaves grow.", pic: { d: `${soil} M50 88 L50 40 M50 70 C36 58 26 62 22 70 C34 76 44 74 50 70 M50 58 C64 46 74 50 78 58 C66 64 56 62 50 58` } },
      { caption: "A flower opens!", pic: { d: `${soil} M50 88 L50 40 M50 72 C36 60 26 64 22 72 C34 78 44 76 50 72 ${flower(30, 0.9)}` } },
    ],
  },
  {
    key: "snowman",
    title: "Build a snowman",
    steps: [
      { caption: "Roll a big snowball.", pic: { d: `${soil} ${c(50, 70, 18)}` } },
      { caption: "Put a smaller ball on top.", pic: { d: `${soil} ${c(50, 70, 18)} ${c(50, 40, 13)}` } },
      { caption: "Add eyes and a nose.", pic: { d: `${soil} ${c(50, 70, 18)} ${c(50, 40, 13)} M50 42 L60 44 L50 46`, fill: `${c(45, 36, 2)} ${c(55, 36, 2)}` } },
      { caption: "Add a hat and arms!", pic: { d: `${soil} ${c(50, 70, 18)} ${c(50, 40, 13)} M50 42 L60 44 L50 46 M34 62 L18 50 M66 62 L82 50 M36 28 L64 28 M41 28 L41 12 L59 12 L59 28`, fill: `${c(45, 36, 2)} ${c(55, 36, 2)}` } },
    ],
  },
  {
    key: "apple",
    title: "Eating an apple",
    steps: [
      { caption: "A big red apple.", pic: { d: apple } },
      { caption: "One crunchy bite.", pic: { d: "M50 30 C35 18 10 22 10 52 C10 80 30 96 50 88 C70 96 90 80 90 70 C80 70 76 60 82 54 C76 50 80 40 88 40 C84 26 65 18 50 30 Z M50 30 C50 22 52 14 56 8" } },
      { caption: "Lots of bites.", pic: { d: "M50 30 C40 24 26 26 30 36 C38 42 38 52 30 58 C38 66 36 76 30 82 C38 90 46 90 50 88 C58 92 66 90 70 82 C62 76 62 66 70 58 C62 52 62 42 70 36 C72 26 60 24 50 30 Z M50 30 C50 22 52 14 56 8" } },
      { caption: "All gone: just the core!", pic: { d: "M50 30 C44 28 40 30 42 36 C46 44 46 52 42 60 C46 70 46 78 42 84 C46 88 54 88 58 84 C54 78 54 70 58 60 C54 52 54 44 58 36 C60 30 56 28 50 30 Z M50 30 C50 22 52 14 56 8" } },
    ],
  },
  {
    key: "tower",
    title: "Build a tower",
    steps: [
      { caption: "One block.", pic: { d: `${soil} ${block(33, 70)}` } },
      { caption: "Two blocks.", pic: { d: `${soil} ${block(33, 70)} ${block(33, 52)}` } },
      { caption: "Three blocks.", pic: { d: `${soil} ${block(33, 70)} ${block(33, 52)} ${block(33, 34)}` } },
      { caption: "A tall tower!", pic: { d: `${soil} ${block(33, 70)} ${block(33, 52)} ${block(33, 34)} ${block(33, 16)} M50 16 L50 4 L62 8 L50 12` } },
    ],
  },
  {
    key: "butterfly",
    title: "Caterpillar to butterfly",
    steps: [
      { caption: "A tiny egg on a leaf.", pic: { d: "M10 70 C30 40 70 40 90 70 C70 90 30 90 10 70 Z M10 70 L90 70", fill: c(50, 62, 4) } },
      { caption: "A hungry caterpillar.", pic: { d: `M10 80 L90 80 ${c(24, 68, 9)} ${c(40, 66, 9)} ${c(56, 66, 9)} ${c(72, 64, 10)} M70 54 L66 46 M76 54 L80 46`, fill: c(75, 62, 1.8) } },
      { caption: "It makes a cocoon.", pic: { d: `M20 12 L80 12 M50 12 L50 22 ${e(50, 50, 14, 28)} M40 40 C46 44 54 44 60 40 M40 54 C46 58 54 58 60 54` } },
      { caption: "Out comes a butterfly!", pic: { d: `M50 30 L50 76 M50 30 L42 16 M50 30 L58 16 M50 40 C30 14 8 24 14 42 C18 54 38 54 50 50 C62 54 82 54 86 42 C92 24 70 14 50 40 Z M50 52 C34 56 24 68 30 78 C38 86 48 74 50 62 C52 74 62 86 70 78 C76 68 66 56 50 52 Z` } },
    ],
  },
  {
    key: "day",
    title: "My day",
    steps: [
      { caption: "Morning: the sun comes up.", pic: { d: `M6 70 L94 70 M28 70 C28 46 72 46 72 70 M50 40 L50 30 M28 48 L20 40 M72 48 L80 40` } },
      { caption: "Daytime: time to play.", pic: { d: `${c(50, 50, 16)} ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `M${(50 + 22 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(50 + 22 * Math.sin((a * Math.PI) / 180)).toFixed(1)} L${(50 + 32 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(50 + 32 * Math.sin((a * Math.PI) / 180)).toFixed(1)}`).join(" ")}` } },
      { caption: "Evening: the sun goes down.", pic: { d: `M6 50 L94 50 M30 50 C30 30 70 30 70 50 M20 62 L80 62 M30 74 L70 74` } },
      { caption: "Night: the moon and stars.", pic: { d: "M58 14 C36 18 24 36 24 54 C24 74 40 88 60 88 C46 80 38 68 38 52 C38 36 46 22 58 14 Z M74 30 L76 36 L82 36 L77 40 L79 46 L74 42 L69 46 L71 40 L66 36 L72 36 Z" } },
    ],
  },
];

// ───────── Life skills (positive, step by step) ─────────

const brush = "M8 64 L60 44 M60 44 L74 38 L80 50 L66 56 Z M64 46 L66 40 M68 44 L70 38 M72 42 L74 36";
const tooth = "M30 20 C40 12 46 18 50 18 C54 18 60 12 70 20 C80 28 76 46 72 56 C70 70 68 86 62 86 C56 86 56 66 50 66 C44 66 44 86 38 86 C32 86 30 70 28 56 C24 46 20 28 30 20 Z";
const tap = "M14 20 L50 20 L50 32 L42 32 L42 26 L14 26 Z M30 20 L30 12 M24 12 L36 12";
const hand = "M30 90 L30 50 C30 44 38 44 38 50 L38 30 C38 24 46 24 46 30 L46 26 C46 20 54 20 54 26 L54 30 C54 24 62 24 62 30 L62 52 C66 44 74 46 72 54 L64 74 C60 84 54 90 46 90 Z";
const tshirt = "M30 14 L42 10 C44 18 56 18 58 10 L70 14 L88 30 L78 40 L70 34 L70 90 L30 90 L30 34 L22 40 L12 30 Z";
const trousers = "M28 10 L72 10 L76 90 L56 90 L50 40 L44 90 L24 90 Z";
const sock = "M36 8 L60 8 L60 56 C60 60 64 64 72 66 C84 70 84 90 70 90 L42 90 C34 90 34 84 36 78 Z";
const shoe = "M10 70 L10 50 C10 44 16 42 22 44 L40 52 C52 56 66 56 78 58 C90 60 92 70 90 76 L10 76 Z M10 70 L90 70 M30 50 L36 46 M38 54 L44 50";
const coat = "M36 10 L64 10 L84 22 L94 70 L82 73 L74 42 L74 92 L26 92 L26 42 L18 73 L6 70 L16 22 Z M50 22 L50 92 M36 10 L50 24 L64 10 M30 60 L42 60 M58 60 L70 60";
const towel = "M20 14 L80 14 L80 86 L20 86 Z M20 70 L80 70 M20 76 L80 76";

export const LIFE_SKILLS: { key: string; title: string; steps: { pic: Pic; caption: string }[] }[] = [
  {
    key: "teeth",
    title: "Brushing my teeth",
    steps: [
      { caption: "Put a little toothpaste on the brush.", pic: { d: `${brush} M64 34 C66 26 74 26 76 32` } },
      { caption: "Brush every tooth, round and round.", pic: { d: `${tooth} ${c(84, 20, 5)} ${c(16, 30, 4)} ${c(86, 44, 3)}` } },
      { caption: "Spit and rinse with water.", pic: { d: "M28 30 L72 30 L66 90 L34 90 Z M30 44 L70 44" } },
      { caption: "Smile! Clean teeth.", pic: { d: `${tooth} M42 40 C46 46 54 46 58 40 M86 10 L88 16 L94 18 L88 20 L86 26 L84 20 L78 18 L84 16 Z`, fill: `${c(42, 32, 2.5)} ${c(58, 32, 2.5)}` } },
    ],
  },
  {
    key: "hands",
    title: "Washing my hands",
    steps: [
      { caption: "Turn on the water.", pic: { d: `${tap} M46 40 L46 48 M46 56 L46 64 M46 72 L46 80` } },
      { caption: "Rub on the soap.", pic: { d: `${rr(22, 48, 56, 30, 10)} ${c(30, 34, 6)} ${c(46, 28, 8)} ${c(64, 34, 6)}` } },
      { caption: "Scrub your hands for 20 seconds.", pic: { d: `${hand} ${c(80, 30, 5)} ${c(20, 40, 4)} ${c(84, 50, 3)}` } },
      { caption: "Dry them with a towel.", pic: { d: towel } },
    ],
  },
  {
    key: "dressed",
    title: "Getting dressed",
    steps: [
      { caption: "Put on your T-shirt.", pic: { d: tshirt } },
      { caption: "Then your trousers.", pic: { d: trousers } },
      { caption: "Next your socks.", pic: { d: sock } },
      { caption: "Then your shoes.", pic: { d: shoe } },
      { caption: "Last, your coat!", pic: { d: coat, fill: `${c(56, 38, 2.5)} ${c(56, 52, 2.5)} ${c(56, 66, 2.5)} ${c(56, 80, 2.5)}` } },
    ],
  },
  {
    key: "tidy",
    title: "Tidying up",
    steps: [
      { caption: "Pick up the toys.", pic: { d: `${block(10, 70)} ${c(70, 76, 12)} M40 40 L60 40 L60 60 L40 60 Z` } },
      { caption: "Put them in the box.", pic: { d: `M14 44 L86 44 L80 90 L20 90 Z M14 44 L24 30 L76 30 L86 44 ${c(50, 22, 10)}` } },
      { caption: "Put the books on the shelf.", pic: { d: "M8 86 L92 86 M14 86 L14 40 L26 40 L26 86 M28 86 L28 34 L40 34 L40 86 M42 86 L42 44 L54 44 L54 86 M58 86 L64 46 L76 48 L70 86" } },
      { caption: "All tidy. Well done!", pic: { d: "M20 52 L42 74 L82 26", fill: undefined } },
    ],
  },
];

/** Big pictures for single feelings and life-skill posters. */
export { poly };
