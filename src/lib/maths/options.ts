/**
 * The maths maker form → sheet options. Client-safe: the live preview and the
 * download route turn the same form values into the same sheet.
 */
import type { PaperSize } from "@/lib/sheets/doc";
import type { MathsSheetOptions } from "@/lib/sheets/maths-sheet";
import { GRADES, LEVEL_INFO, OPERATIONS, levelForGrade, operationsForGrade, type Grade, type Level, type Operation } from "./generate";
import type { MathsLanguage } from "./text";

export type MathsForm = {
  op: Operation | "mixed";
  level: Level;
  /** Mixed sheets: the class and which operations to mix. */
  grade: Grade;
  mixedOps: Operation[];
  /** Multiplication level 3. */
  tables: number[];
  count: 10 | 20 | 30;
  layout: "horizontal" | "vertical";
  wordProblems: boolean;
  nameLine: boolean;
  language: MathsLanguage;
  seed: number;
  /** Keys of the previous sheet's questions (set by "Generate new sheet"). */
  avoid: string[];
  paper: PaperSize;
};

export const DEFAULT_MATHS_FORM: MathsForm = {
  op: "add",
  level: 2,
  grade: "class-1",
  mixedOps: ["add", "subtract"],
  tables: [2, 3, 4, 5, 6, 7, 8, 9, 10],
  count: 20,
  layout: "horizontal",
  wordProblems: false,
  nameLine: true,
  language: "en",
  seed: 1,
  avoid: [],
  paper: "A4",
};

/** The operations a mixed sheet uses: the chosen ones that this class has (at least one). */
export function mixedParts(grade: Grade, chosen: Operation[]) {
  const available = operationsForGrade(grade);
  const ops = available.filter((op) => chosen.includes(op));
  return (ops.length ? ops : available).map((op) => ({ op, level: levelForGrade(op, grade)! }));
}

export function toSheetOptions(f: MathsForm): MathsSheetOptions {
  const parts = f.op === "mixed" ? mixedParts(f.grade, f.mixedOps) : [{ op: f.op, level: f.level }];
  return {
    parts,
    grade: f.op === "mixed" ? f.grade : undefined,
    count: f.count,
    tables: f.tables,
    wordProblems: f.wordProblems && parts.some((p) => p.level > 1),
    layout: f.layout,
    nameLine: f.nameLine,
    language: f.language,
    seed: f.seed,
    avoid: f.avoid,
    paper: f.paper,
  };
}

/** Reads a preset from the URL (?op=divide&level=3&seed=42, ?op=mixed&grade=class-3, ?tables=2,5, ?words=1). Unknown values are ignored. */
export function formFromParams(get: (key: string) => string | null): Partial<MathsForm> {
  const out: Partial<MathsForm> = {};
  const op = get("op");
  if (op && ([...OPERATIONS, "mixed"] as string[]).includes(op)) out.op = op as MathsForm["op"];
  const level = Number(get("level"));
  if (level >= 1 && level <= 6) out.level = level as Level;
  const grade = get("grade");
  if (grade && GRADES.some((g) => g.slug === grade)) out.grade = grade as Grade;
  const seed = Number(get("seed"));
  if (Number.isInteger(seed) && seed > 0 && seed <= 1_000_000) out.seed = seed;
  if (get("words") === "1") out.wordProblems = true;
  const tables = get("tables")?.split(",").map(Number).filter((n) => n >= 2 && n <= 10);
  if (tables?.length) out.tables = tables;
  if (out.op && out.op !== "mixed" && out.level && LEVEL_INFO[out.op][out.level].layouts[0] === "vertical") out.layout = "vertical";
  return out;
}
