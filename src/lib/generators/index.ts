import "server-only";
import { generator as prewriting } from "./prewriting";
import { capitalGenerator, letterPictureGenerator, smallGenerator } from "./letters";
import { generator as numbers } from "./numbers";
import { generator as counting } from "./counting";
import { generator as shapes } from "./shapes";
import { generator as mazes } from "./mazes";
import { generator as dotToDot } from "./dot-to-dot";
import { generator as matching } from "./matching";
import { generator as patterns } from "./patterns";
import { generator as addSubtract } from "./add-subtract";
import { colourByNumberGenerator, colouringGenerator } from "./colouring";
import { barakhadiGenerator, letterPictureHiGenerator, missingLetterGenerator, swarGenerator, vyanjanGenerator } from "./hindi-letters";
import { colouringHiGenerator, matchingHiGenerator, matraGenerator, numbersHiGenerator, wordsHiGenerator } from "./hindi-words";
import { cuttingGenerator } from "./skills/cutting";
import { cutPasteGenerator } from "./skills/cut-paste";
import { colourLinesGenerator, dotMarkerGenerator, lacingGenerator, playdoughGenerator } from "./skills/motor";
import { foldingGenerator, puzzlesGenerator } from "./skills/fold-puzzle";
import { lifeSkillsGenerator, sequencingGenerator } from "./skills/sequence-life";
import { howToDrawGenerator } from "./how-to-draw";
import { christmasTracingGenerator } from "./christmas";
import type { Generator } from "./types";

/** All sections, in the order they appear in the admin and on the site. Numbers match the plan (1–14). */
export const GENERATORS: Generator[] = [
  prewriting, // 1
  capitalGenerator, // 2
  smallGenerator, // 3
  letterPictureGenerator, // 4
  numbers, // 5
  counting, // 6
  shapes, // 7
  mazes, // 8
  dotToDot, // 9
  matching, // 10
  patterns, // 11
  addSubtract, // 12
  colouringGenerator, // 13
  colourByNumberGenerator, // 14
  // Hindi (language "hi")
  swarGenerator, // 15
  vyanjanGenerator, // 16
  letterPictureHiGenerator, // 17
  matraGenerator, // 18
  barakhadiGenerator, // 19
  wordsHiGenerator, // 20
  matchingHiGenerator, // 21
  missingLetterGenerator, // 22
  numbersHiGenerator, // 23
  colouringHiGenerator, // 24
  // Fine motor and life skills (category "skills")
  cuttingGenerator, // 25
  cutPasteGenerator, // 26
  colourLinesGenerator, // 27
  dotMarkerGenerator, // 28
  playdoughGenerator, // 29
  lacingGenerator, // 30
  foldingGenerator, // 31
  puzzlesGenerator, // 32
  sequencingGenerator, // 33
  lifeSkillsGenerator, // 34
  howToDrawGenerator, // 35
  // Festivals (theme "christmas" sets also come from colouring, counting, sums, matching and dot-to-dot)
  christmasTracingGenerator, // 36
];

/** The fine-motor and life-skills sections (Skills hub, workbooks, "All skill sections"). */
export const SKILL_SECTIONS = GENERATORS.filter((g) => g.category === "skills").map((g) => g.section);

/** Sections whose sheets are in Hindi (for the "All Hindi sections" pickers). */
export const HINDI_SECTIONS = GENERATORS.filter((g) => g.language === "hi").map((g) => g.section);

export const generatorFor = (section: string) => GENERATORS.find((g) => g.section === section);

/** Loads what generators need before combos()/spec() run (Hindi data, the text shaper). */
export async function prepareGenerators(gens: Generator[] = GENERATORS) {
  for (const g of gens) await g.prepare?.();
}
export { runGenerator } from "./common";
export type { GenerateInput, Generator, AgeGroup } from "./types";
