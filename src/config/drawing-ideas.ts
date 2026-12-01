/**
 * Ideas the content agent can suggest as new step drawings, and the festival/season
 * calendar it uses. The agent only creates DRAFT tasks ("needs new SVG: …"); a person
 * draws the SVG, uploads it in Admin → Drawings and reviews it.
 * Festival months are approximate (some dates move each year): adjust here.
 */
import type { RegionCode } from "./regions";

export type DrawingIdea = { name: string; theme: "animals" | "nature" | "things" | "seasonal"; difficulty: "EASY" | "MEDIUM" | "HARD"; season?: string; why: string };

export const DRAWING_IDEAS: DrawingIdea[] = [
  { name: "giraffe", theme: "animals", difficulty: "MEDIUM", why: "popular animal, long neck from an oval and lines" },
  { name: "frog", theme: "animals", difficulty: "EASY", why: "simple circles and ovals" },
  { name: "whale", theme: "animals", difficulty: "EASY", why: "one big curve and a tail" },
  { name: "pig", theme: "animals", difficulty: "EASY", why: "circle face, oval snout" },
  { name: "bee", theme: "animals", difficulty: "EASY", why: "oval with stripes" },
  { name: "octopus", theme: "animals", difficulty: "MEDIUM", why: "dome and wavy legs" },
  { name: "hen", theme: "animals", difficulty: "MEDIUM", why: "farm favourite" },
  { name: "cow", theme: "animals", difficulty: "HARD", why: "farm favourite, rectangles and ovals" },
  { name: "rainbow", theme: "nature", difficulty: "EASY", why: "curves only" },
  { name: "cactus", theme: "nature", difficulty: "EASY", why: "rounded rectangles" },
  { name: "moon-and-stars", theme: "nature", difficulty: "EASY", why: "bedtime theme" },
  { name: "bus", theme: "things", difficulty: "MEDIUM", why: "Things That Go book" },
  { name: "aeroplane", theme: "things", difficulty: "MEDIUM", why: "Things That Go book" },
  { name: "bicycle", theme: "things", difficulty: "HARD", why: "two circles and lines" },
  { name: "crown", theme: "things", difficulty: "EASY", why: "zigzag and circles" },
  { name: "egg-easter", theme: "seasonal", difficulty: "EASY", season: "Easter", why: "Easter egg with patterns" },
  { name: "bunny-easter", theme: "seasonal", difficulty: "MEDIUM", season: "Easter", why: "Easter bunny" },
  { name: "pichkari", theme: "seasonal", difficulty: "MEDIUM", season: "Holi", why: "Holi water gun" },
  { name: "colour-splash", theme: "seasonal", difficulty: "EASY", season: "Holi", why: "Holi colours" },
  { name: "rakhi", theme: "seasonal", difficulty: "EASY", season: "Raksha Bandhan", why: "circle and string" },
  { name: "ganesha-modak", theme: "seasonal", difficulty: "EASY", season: "Ganesh Chaturthi", why: "modak sweet (no deity drawing)" },
  { name: "lantern", theme: "seasonal", difficulty: "EASY", season: "Diwali", why: "akash kandil lantern" },
  { name: "rangoli", theme: "seasonal", difficulty: "MEDIUM", season: "Diwali", why: "symmetric pattern" },
  { name: "ghost", theme: "seasonal", difficulty: "EASY", season: "Halloween", why: "friendly ghost, one curve" },
  { name: "bat", theme: "seasonal", difficulty: "MEDIUM", season: "Halloween", why: "symmetric wings" },
  { name: "present", theme: "seasonal", difficulty: "EASY", season: "Christmas", why: "square and bow" },
  { name: "stocking", theme: "seasonal", difficulty: "EASY", season: "Christmas", why: "boot shape" },
  { name: "reindeer", theme: "seasonal", difficulty: "HARD", season: "Christmas", why: "circle face, antlers" },
  { name: "sandcastle", theme: "seasonal", difficulty: "MEDIUM", season: "Summer", why: "rectangles and triangles" },
  { name: "sunglasses", theme: "seasonal", difficulty: "EASY", season: "Summer", why: "two circles and a line" },
];

/** Festivals and seasons: months (1–12) they fall in, per region. */
export const SEASONS: { name: string; months: number[]; regions: RegionCode[] }[] = [
  { name: "Christmas", months: [12], regions: ["uk", "us", "eu", "in"] },
  { name: "Diwali", months: [10, 11], regions: ["in", "uk"] },
  { name: "Holi", months: [3], regions: ["in"] },
  { name: "Easter", months: [3, 4], regions: ["uk", "us", "eu"] },
  { name: "Halloween", months: [10], regions: ["uk", "us", "eu"] },
  { name: "Raksha Bandhan", months: [8], regions: ["in"] },
  { name: "Ganesh Chaturthi", months: [8, 9], regions: ["in"] },
  { name: "Summer", months: [6, 7, 8], regions: ["uk", "us", "eu"] },
];
