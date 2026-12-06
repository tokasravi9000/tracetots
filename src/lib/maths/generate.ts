/**
 * Maths practice questions: addition, subtraction, multiplication and division,
 * 6 levels each, from Nursery to Class 5. Pure and client-safe: the live preview,
 * the PDF and the answer key all come from the same seed, so they always match.
 */
import { int, pickOne, seeded, shuffled, type Rand } from "./random";
import { wordProblem } from "./word-problems";

export const OPERATIONS = ["add", "subtract", "multiply", "divide"] as const;
export type Operation = (typeof OPERATIONS)[number];
export const LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type Level = (typeof LEVELS)[number];

export const GRADES = [
  { slug: "nursery", name: "Nursery" },
  { slug: "lkg", name: "LKG" },
  { slug: "ukg", name: "UKG" },
  { slug: "class-1", name: "Class 1" },
  { slug: "class-2", name: "Class 2" },
  { slug: "class-3", name: "Class 3" },
  { slug: "class-4", name: "Class 4" },
  { slug: "class-5", name: "Class 5" },
] as const;
export type Grade = (typeof GRADES)[number]["slug"];

/** How a question is drawn. Pictures for level 1; long division for division levels 5–6. */
export type Layout = "picture" | "horizontal" | "vertical" | "long-division";

export const OPERATION_INFO: Record<Operation, { name: string; sign: string; verb: string }> = {
  add: { name: "Addition", sign: "+", verb: "Add" },
  subtract: { name: "Subtraction", sign: "−", verb: "Subtract" },
  multiply: { name: "Multiplication", sign: "×", verb: "Multiply" },
  divide: { name: "Division", sign: "÷", verb: "Divide" },
};

export type Question = {
  op: Operation;
  level: Level;
  /** a + b (+ c), a − b, a × b, a ÷ b. */
  operands: number[];
  /** Sum, difference, product or quotient. */
  answer: number;
  /** Division only (0 otherwise). */
  remainder: number;
  /** Uses carrying (addition) or borrowing (subtraction). */
  regroup: boolean;
  /** Child-friendly story version of the same sum (when word problems are on). */
  wordProblem?: string;
};

type Ctx = { index: number; total: number; tables: number[] };
type LevelInfo = {
  label: string;
  /** Classes this level is meant for (used for "mixed" sheets and the SEO pages). */
  grades: Grade[];
  layouts: Layout[];
  /** Most different questions this level can make (pictures take room, so 10). */
  capacity?: (tables: number[]) => number;
  make: (rand: Rand, ctx: Ctx) => Omit<Question, "level" | "wordProblem">;
};

// ───────── Column arithmetic checks (also used by the tests) ─────────

const digitsOf = (n: number) => String(n).split("").reverse().map(Number);

/** True when adding the numbers column by column needs a carry (a column adds up to 10 or more). */
export function hasCarry(nums: number[]): boolean {
  const cols = Math.max(...nums.map((n) => String(n).length));
  for (let c = 0; c < cols; c++) if (nums.reduce((s, n) => s + (digitsOf(n)[c] ?? 0), 0) >= 10) return true;
  return false;
}

/** True when a − b needs borrowing in any column (a top digit smaller than the one below it). */
export function hasBorrow(a: number, b: number): boolean {
  const da = digitsOf(a);
  return digitsOf(b).some((d, i) => d > (da[i] ?? 0));
}

/** Columns of `a` that are borrowed from (in order). A 0 in that list means "borrowing across a zero". */
function borrowChain(a: number, b: number): number[] {
  const da = digitsOf(a);
  const db = digitsOf(b);
  const from: number[] = [];
  let borrow = 0;
  for (let i = 0; i < da.length; i++) {
    const top = da[i]! - borrow;
    if (top < (db[i] ?? 0)) {
      borrow = 1;
      if (i + 1 < da.length) from.push(da[i + 1]!);
    } else borrow = 0;
  }
  return from;
}

/** True when a − b has to borrow through a 0 (e.g. 5003 − 1278). */
export const borrowsAcrossZero = (a: number, b: number) => borrowChain(a, b).includes(0);

// ───────── Builders ─────────

const add = (...operands: number[]) => ({
  op: "add" as const,
  operands,
  answer: operands.reduce((s, n) => s + n, 0),
  remainder: 0,
  regroup: hasCarry(operands),
});
const sub = (a: number, b: number) => ({ op: "subtract" as const, operands: [a, b], answer: a - b, remainder: 0, regroup: hasBorrow(a, b) });
const mul = (a: number, b: number) => ({ op: "multiply" as const, operands: [a, b], answer: a * b, remainder: 0, regroup: false });
const div = (a: number, b: number) => ({ op: "divide" as const, operands: [a, b], answer: Math.floor(a / b), remainder: a % b, regroup: false });

/** Retries `make` until `ok` holds (every rule below has plenty of valid numbers). */
function until<T>(make: () => T, ok: (v: T) => boolean): T {
  for (let i = 0; i < 1000; i++) {
    const v = make();
    if (ok(v)) return v;
  }
  throw new Error("maths: could not find numbers that fit the level");
}

const nDigit = (rand: Rand, n: number) => int(rand, 10 ** (n - 1), 10 ** n - 1);
/** A number of n digits where some middle digits are 0 (for borrowing across zeros). */
function withZeros(rand: Rand, n: number) {
  const d = [int(rand, 1, 9)];
  for (let i = 1; i < n; i++) d.push(i < n - 1 && rand() < 0.5 ? 0 : int(rand, 0, 9));
  return Number(d.join(""));
}
const firstHalf = (ctx: Ctx) => ctx.index < Math.ceil(ctx.total / 2);
const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export const LEVEL_INFO: Record<Operation, Record<Level, LevelInfo>> = {
  add: {
    1: { label: "Picture addition up to 5", grades: ["nursery", "lkg"], layouts: ["picture"], capacity: () => 10, make: (r) => { const a = int(r, 1, 4); return add(a, int(r, 1, 5 - a)); } },
    2: { label: "Sums up to 10", grades: ["lkg", "ukg"], layouts: ["horizontal", "vertical"], capacity: () => 45, make: (r) => { const a = int(r, 1, 9); return add(a, int(r, 1, Math.min(9, 10 - a))); } },
    3: { label: "Sums up to 20", grades: ["ukg", "class-1"], layouts: ["horizontal", "vertical"], make: (r) => until(() => { const a = int(r, 2, 18); return add(a, int(r, 1, 20 - a)); }, (q) => q.answer > 10) },
    4: {
      label: "2-digit + 1-digit and 2-digit + 2-digit, no carrying",
      grades: ["class-1", "class-2"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) => {
        const a1 = int(r, 0, 8);
        const a10 = int(r, 1, 8);
        if (firstHalf(ctx)) return add(a10 * 10 + a1, int(r, 1, 9 - a1));
        return add(a10 * 10 + a1, int(r, 1, 9 - a10) * 10 + int(r, 0, 9 - a1));
      },
    },
    5: {
      label: "2-digit and 3-digit with carrying",
      grades: ["class-2", "class-3"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) =>
        until(() => (firstHalf(ctx) ? add(nDigit(r, 2), nDigit(r, 2)) : add(nDigit(r, 3), nDigit(r, int(r, 2, 3)))), (q) => q.regroup),
    },
    6: {
      label: "4-digit and 5-digit, and adding 3 numbers",
      grades: ["class-4", "class-5"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) => {
        const part = Math.floor((ctx.index * 3) / ctx.total); // thirds: 4-digit, 5-digit, three numbers
        if (part === 0) return add(nDigit(r, 4), nDigit(r, 4));
        if (part === 1) return add(nDigit(r, 5), nDigit(r, int(r, 4, 5)));
        return add(nDigit(r, 4), nDigit(r, 4), nDigit(r, int(r, 3, 4)));
      },
    },
  },
  subtract: {
    1: { label: "Picture subtraction within 5", grades: ["nursery", "lkg"], layouts: ["picture"], capacity: () => 10, make: (r) => { const a = int(r, 2, 5); return sub(a, int(r, 1, a - 1)); } },
    2: { label: "Within 10", grades: ["lkg", "ukg"], layouts: ["horizontal", "vertical"], capacity: () => 45, make: (r) => { const a = int(r, 2, 10); return sub(a, int(r, 1, a - 1)); } },
    3: { label: "Within 20", grades: ["ukg", "class-1"], layouts: ["horizontal", "vertical"], make: (r) => { const a = int(r, 11, 20); return sub(a, int(r, 1, a - 1)); } },
    4: {
      label: "2-digit, no borrowing",
      grades: ["class-1", "class-2"],
      layouts: ["vertical", "horizontal"],
      make: (r) =>
        until(() => {
          const a1 = int(r, 0, 9);
          const a10 = int(r, 1, 9);
          return sub(a10 * 10 + a1, int(r, 0, a10) * 10 + int(r, 0, a1));
        }, (q) => q.operands[1]! > 0 && q.answer > 0),
    },
    5: {
      label: "2-digit and 3-digit with borrowing",
      grades: ["class-2", "class-3"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) =>
        until(() => {
          const a = firstHalf(ctx) ? nDigit(r, 2) : nDigit(r, 3);
          return sub(a, int(r, 2, a - 1));
        }, (q) => q.regroup && q.answer > 0 && String(q.operands[1]).length >= String(q.operands[0]).length - 1),
    },
    6: {
      label: "4-digit and 5-digit, borrowing across zeros",
      grades: ["class-4", "class-5"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) => {
        const n = firstHalf(ctx) ? 4 : 5;
        const acrossZero = ctx.index % 2 === 0;
        return until(() => {
          const a = acrossZero ? withZeros(r, n) : nDigit(r, n);
          return sub(a, nDigit(r, int(r, n - 1, n)));
        }, (q) => q.answer > 0 && q.regroup && (!acrossZero || borrowsAcrossZero(q.operands[0]!, q.operands[1]!)));
      },
    },
  },
  multiply: {
    1: { label: "Equal groups with pictures", grades: ["class-1", "class-2"], layouts: ["picture"], capacity: () => 10, make: (r) => mul(int(r, 2, 5), int(r, 2, 5)) },
    2: { label: "Tables of 2, 5 and 10", grades: ["class-2"], layouts: ["horizontal", "vertical"], capacity: () => 30, make: (r) => mul(pickOne(r, [2, 5, 10]), int(r, 1, 10)) },
    3: {
      label: "Tables 2 to 10",
      grades: ["class-2", "class-3"],
      layouts: ["horizontal", "vertical"],
      capacity: (tables) => tables.length * 10,
      make: (r, ctx) => mul(pickOne(r, ctx.tables), int(r, 1, 10)),
    },
    4: { label: "2-digit × 1-digit", grades: ["class-3"], layouts: ["vertical", "horizontal"], make: (r) => mul(int(r, 11, 99), int(r, 2, 9)) },
    5: {
      label: "3-digit × 1-digit and 2-digit × 2-digit",
      grades: ["class-4"],
      layouts: ["vertical", "horizontal"],
      make: (r, ctx) => (firstHalf(ctx) ? mul(nDigit(r, 3), int(r, 2, 9)) : mul(int(r, 11, 99), int(r, 11, 99))),
    },
    6: { label: "3-digit × 2-digit", grades: ["class-5"], layouts: ["vertical", "horizontal"], make: (r) => mul(nDigit(r, 3), int(r, 11, 99)) },
  },
  divide: {
    1: {
      label: "Equal sharing with pictures",
      grades: ["class-2"],
      layouts: ["picture"],
      capacity: () => 10,
      make: (r) => { const groups = int(r, 2, 4); return div(groups * int(r, 1, 5), groups); },
    },
    2: {
      label: "Division facts from tables 2 to 10",
      grades: ["class-2", "class-3"],
      layouts: ["horizontal"],
      make: (r) => { const d = pickOne(r, TABLES); return div(d * int(r, 1, 10), d); },
    },
    3: {
      label: "2-digit ÷ 1-digit, no remainder",
      grades: ["class-3"],
      layouts: ["horizontal"],
      make: (r) => { const d = int(r, 2, 9); return div(d * int(r, Math.ceil(10 / d), Math.floor(99 / d)), d); },
    },
    4: {
      label: "2-digit ÷ 1-digit with remainder",
      grades: ["class-3"],
      layouts: ["horizontal"],
      make: (r) => until(() => { const d = int(r, 2, 9); return div(int(r, Math.max(10, d + 1), 99), d); }, (q) => q.remainder > 0),
    },
    5: { label: "3-digit ÷ 1-digit (long division)", grades: ["class-4"], layouts: ["long-division"], make: (r) => div(nDigit(r, 3), int(r, 2, 9)) },
    6: {
      label: "4-digit ÷ 1-digit and 3-digit ÷ 2-digit",
      grades: ["class-5"],
      layouts: ["long-division"],
      make: (r, ctx) => (firstHalf(ctx) ? div(nDigit(r, 4), int(r, 2, 9)) : div(nDigit(r, 3), int(r, 11, 99))),
    },
  },
};

/** Levels with no remainder must divide exactly. */
export const NO_REMAINDER_LEVELS: Level[] = [1, 2, 3];

// ───────── Sheets ─────────

export type SheetPart = { op: Operation; level: Level };

export type MathsOptions = {
  /** One part for a single operation; several for a mixed sheet. */
  parts: SheetPart[];
  count: 10 | 20 | 30;
  /** Multiplication level 3: which tables (default 2 to 10). */
  tables?: number[];
  wordProblems: boolean;
  seed: number;
  /**
   * Questions on the previous sheet (as questionKey()), left out of this one while the level
   * still has other questions, so "Generate new sheet" repeats as few as possible.
   */
  avoid?: string[];
};

/** "Generate new sheet" should repeat at most this many questions from the sheet before it. */
export const MAX_REPEATS = 5;

/** The level of an operation for a class, for mixed sheets (the highest level meant for that class). */
export function levelForGrade(op: Operation, grade: Grade): Level | null {
  const found = LEVELS.filter((l) => LEVEL_INFO[op][l].grades.includes(grade));
  return found.length ? found[found.length - 1]! : null;
}

/** Operations that have a level for this class (division starts in Class 2). */
export const operationsForGrade = (grade: Grade) => OPERATIONS.filter((op) => levelForGrade(op, grade) !== null);

const cleanTables = (tables?: number[]) => {
  const t = [...new Set((tables ?? TABLES).filter((n) => TABLES.includes(n)))].sort((a, b) => a - b);
  return t.length ? t : TABLES;
};

/** Most questions these options can make without repeating one. */
export function maxQuestions(parts: SheetPart[], tables?: number[]): number {
  return parts.reduce((s, p) => s + (LEVEL_INFO[p.op][p.level].capacity?.(cleanTables(tables)) ?? Infinity), 0);
}

/** How many questions each part gets: spread evenly, never above what a part can make. */
function split(parts: SheetPart[], count: number, tables: number[]): number[] {
  const caps = parts.map((p) => LEVEL_INFO[p.op][p.level].capacity?.(tables) ?? Infinity);
  const out = parts.map(() => 0);
  for (let given = 0, i = 0; given < count && i < count * parts.length; i++) {
    const k = i % parts.length;
    if (out[k]! < caps[k]!) {
      out[k]!++;
      given++;
    }
  }
  return out;
}

const key = (q: Pick<Question, "op" | "operands">) => `${q.op}:${q.operands.join(",")}`;
/** Identifies a question regardless of layout or word problem, e.g. "add:7,5". */
export const questionKey = key;

/** How many of these questions were on the previous sheet. */
export const repeatedCount = (questions: Question[], avoid: string[] = []) => {
  const old = new Set(avoid);
  return questions.filter((q) => old.has(key(q))).length;
};

/**
 * The questions for a sheet. Same options and seed → same questions, in the same order.
 * Never repeats a question; word problems (if on) come last because they need more room.
 */
export function generateQuestions(options: MathsOptions): Question[] {
  const rand = seeded(options.seed);
  const tables = cleanTables(options.tables);
  const count = Math.min(options.count, maxQuestions(options.parts, tables));
  const per = split(options.parts, count, tables);
  const seen = new Set<string>();
  const avoid = new Set(options.avoid ?? []);

  const groups = options.parts.map((part, k) => {
    const info = LEVEL_INFO[part.op][part.level];
    const total = per[k]!;
    const list: Question[] = [];
    for (let tries = 0; list.length < total; tries++) {
      if (tries > total * 750) throw new Error("maths: not enough different questions for this level");
      const q: Question = { ...info.make(rand, { index: list.length, total, tables }), level: part.level };
      if (seen.has(key(q))) continue;
      // Skip the previous sheet's questions until the level seems to have no new ones left.
      if (avoid.has(key(q)) && tries < total * 250) continue;
      seen.add(key(q));
      list.push(q);
    }
    return list;
  });

  // Mixed sheets alternate operations; a single operation keeps the level's order (easier first).
  const ordered: Question[] = [];
  for (let i = 0; ordered.length < count; i++) for (const g of groups) if (g[i]) ordered.push(g[i]!);

  if (!options.wordProblems) return ordered;
  // About one in five become word problems (at least 2), taken from the end of the sheet.
  const want = Math.max(2, Math.round(count / 5));
  const candidates = shuffled(rand, ordered.map((_, i) => i).filter((i) => ordered[i]!.level > 1)).slice(0, want);
  const words: Question[] = [];
  for (const i of candidates.sort((a, b) => a - b)) {
    const text = wordProblem(ordered[i]!, rand);
    if (text) words.push({ ...ordered[i]!, wordProblem: text });
  }
  const used = new Set(words.map(key));
  return [...ordered.filter((q) => !used.has(key(q))), ...words];
}

/** The layout a question is drawn in: the chosen one if its level allows it, otherwise the level's own. */
export function layoutFor(q: Pick<Question, "op" | "level">, chosen: "horizontal" | "vertical"): Layout {
  const allowed = LEVEL_INFO[q.op][q.level].layouts;
  return allowed.includes(chosen) ? chosen : allowed[0]!;
}

/** "7 + 5", "56 ÷ 7" (for the answer key and screen readers). */
export const questionText = (q: Pick<Question, "op" | "operands">) => q.operands.join(` ${OPERATION_INFO[q.op].sign} `);

/** "12", "8 r 3" (division with a remainder). */
export const answerText = (q: Pick<Question, "answer" | "remainder" | "op">) =>
  q.op === "divide" && q.remainder ? `${q.answer} r ${q.remainder}` : String(q.answer);
