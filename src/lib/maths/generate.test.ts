import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GRADES,
  LEVELS,
  LEVEL_INFO,
  MAX_REPEATS,
  NO_REMAINDER_LEVELS,
  OPERATIONS,
  borrowsAcrossZero,
  generateQuestions,
  hasBorrow,
  hasCarry,
  levelForGrade,
  maxQuestions,
  operationsForGrade,
  questionKey,
  repeatedCount,
  type Level,
  type MathsOptions,
  type Operation,
  type Question,
} from "./generate";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const COUNTS = [10, 20, 30] as const;
const digits = (n: number) => String(n).length;

/** Every sheet the maker can make for one level (all seeds and sizes it allows). */
function* sheets(op: Operation, level: Level, wordProblems = false) {
  for (const seed of SEEDS)
    for (const count of COUNTS) {
      if (count > maxQuestions([{ op, level }])) continue;
      yield generateQuestions({ parts: [{ op, level }], count, wordProblems, seed });
    }
}
const all = (op: Operation, level: Level) => [...sheets(op, level)].flat();
const recompute = (q: Question) => {
  const [a, b] = q.operands as [number, number];
  if (q.op === "add") return { answer: q.operands.reduce((s, n) => s + n, 0), remainder: 0 };
  if (q.op === "subtract") return { answer: a - b, remainder: 0 };
  if (q.op === "multiply") return { answer: a * b, remainder: 0 };
  return { answer: Math.floor(a / b), remainder: a % b };
};

test("column checks: carrying and borrowing", () => {
  assert.equal(hasCarry([23, 45]), false);
  assert.equal(hasCarry([27, 45]), true); // 7 + 5
  assert.equal(hasCarry([50, 60]), true); // tens carry into hundreds
  assert.equal(hasCarry([1234, 5432, 2]), false);
  assert.equal(hasBorrow(57, 23), false);
  assert.equal(hasBorrow(52, 27), true);
  assert.equal(hasBorrow(305, 20), true); // 0 tens − 2 tens
  assert.equal(hasBorrow(365, 102), false);
  assert.equal(borrowsAcrossZero(5003, 1278), true);
  assert.equal(borrowsAcrossZero(5243, 1278), false);
  assert.equal(borrowsAcrossZero(4012, 1009), false); // the 0 is not borrowed from
});

test("every level: answers are right, nothing negative, no division by zero", () => {
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const q of all(op, level)) {
        const where = `${op} L${level} ${q.operands.join(",")}`;
        assert.deepEqual({ answer: q.answer, remainder: q.remainder }, recompute(q), where);
        assert.ok(q.operands.every((n) => Number.isInteger(n) && n >= 0), where);
        assert.ok(q.answer >= 0 && q.remainder >= 0, where);
        if (op === "divide") {
          assert.ok(q.operands[1]! > 0, `divide by zero: ${where}`);
          assert.ok(q.remainder < q.operands[1]!, where);
          assert.ok(q.answer >= 1, where);
        }
      }
});

test("no duplicate questions on a sheet, and the same seed gives the same sheet", () => {
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const sheet of sheets(op, level, true)) {
        const keys = sheet.map((q) => `${q.op}:${q.operands.join(",")}`);
        assert.equal(new Set(keys).size, keys.length, `${op} L${level}`);
      }
  const options = { parts: [{ op: "add" as const, level: 5 as const }], count: 20 as const, wordProblems: true, seed: 42 };
  assert.deepEqual(generateQuestions(options), generateQuestions(options));
  assert.notDeepEqual(generateQuestions(options), generateQuestions({ ...options, seed: 43 }));
});

test("sheets have the number of questions asked for (picture levels: up to 10)", () => {
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const count of COUNTS) {
        const n = generateQuestions({ parts: [{ op, level }], count, wordProblems: false, seed: 9 }).length;
        assert.equal(n, Math.min(count, maxQuestions([{ op, level }])), `${op} L${level} ×${count}`);
      }
  assert.equal(maxQuestions([{ op: "add", level: 1 }]), 10);
});

test("addition levels: size of numbers and carrying", () => {
  for (const q of all("add", 1)) assert.ok(q.answer <= 5 && q.operands.every((n) => n >= 1));
  for (const q of all("add", 2)) assert.ok(q.answer <= 10 && q.operands.every((n) => n >= 1 && n <= 9));
  for (const q of all("add", 3)) assert.ok(q.answer > 10 && q.answer <= 20);
  for (const q of all("add", 4)) {
    assert.equal(q.regroup, false, `carry in L4: ${q.operands}`);
    assert.equal(digits(q.operands[0]!), 2);
  }
  for (const sheet of sheets("add", 4)) {
    assert.ok(sheet.some((q) => digits(q.operands[1]!) === 1) && sheet.some((q) => digits(q.operands[1]!) === 2), "2-digit + 1-digit and 2-digit + 2-digit");
  }
  for (const q of all("add", 5)) {
    assert.equal(q.regroup, true, `no carry in L5: ${q.operands}`);
    assert.ok([2, 3].includes(digits(q.operands[0]!)));
  }
  for (const sheet of sheets("add", 6)) {
    assert.ok(sheet.some((q) => q.operands.length === 3), "three numbers");
    assert.ok(sheet.some((q) => digits(q.operands[0]!) === 5), "5-digit");
    assert.ok(sheet.every((q) => digits(q.operands[0]!) >= 4));
  }
});

test("subtraction levels: never negative, borrowing only where the level says", () => {
  for (const q of all("subtract", 1)) assert.ok(q.operands[0]! <= 5 && q.answer >= 1);
  for (const q of all("subtract", 2)) assert.ok(q.operands[0]! <= 10);
  for (const q of all("subtract", 3)) assert.ok(q.operands[0]! > 10 && q.operands[0]! <= 20);
  for (const q of all("subtract", 4)) {
    assert.equal(q.regroup, false, `borrow in L4: ${q.operands}`);
    assert.equal(digits(q.operands[0]!), 2);
    assert.ok(q.answer > 0);
  }
  for (const q of all("subtract", 5)) {
    assert.equal(q.regroup, true, `no borrow in L5: ${q.operands}`);
    assert.ok([2, 3].includes(digits(q.operands[0]!)));
  }
  for (const sheet of sheets("subtract", 6)) {
    assert.ok(sheet.every((q) => q.regroup && digits(q.operands[0]!) >= 4));
    assert.ok(sheet.some((q) => borrowsAcrossZero(q.operands[0]!, q.operands[1]!)), "borrowing across zeros");
  }
});

test("multiplication levels", () => {
  for (const q of all("multiply", 1)) assert.ok(q.operands[0]! >= 2 && q.operands[0]! <= 5 && q.operands[1]! <= 5);
  for (const q of all("multiply", 2)) assert.ok([2, 5, 10].includes(q.operands[0]!) && q.operands[1]! <= 10);
  for (const q of all("multiply", 3)) assert.ok(q.operands[0]! >= 2 && q.operands[0]! <= 10);
  const sevens = generateQuestions({ parts: [{ op: "multiply", level: 3 }], tables: [7], count: 30, wordProblems: false, seed: 5 });
  assert.equal(sevens.length, 10, "only 10 different questions from one table");
  assert.ok(sevens.every((q) => q.operands[0] === 7));
  for (const q of all("multiply", 4)) assert.ok(digits(q.operands[0]!) === 2 && digits(q.operands[1]!) === 1);
  for (const q of all("multiply", 5)) assert.ok((digits(q.operands[0]!) === 3 && digits(q.operands[1]!) === 1) || (digits(q.operands[0]!) === 2 && digits(q.operands[1]!) === 2));
  for (const q of all("multiply", 6)) assert.ok(digits(q.operands[0]!) === 3 && digits(q.operands[1]!) === 2);
});

test("division levels: whole answers where there is no remainder", () => {
  for (const level of NO_REMAINDER_LEVELS) for (const q of all("divide", level)) assert.equal(q.remainder, 0, `L${level} ${q.operands}`);
  for (const q of all("divide", 2)) assert.ok(q.operands[1]! >= 2 && q.operands[1]! <= 10 && q.answer <= 10);
  for (const q of all("divide", 3)) assert.ok(digits(q.operands[0]!) === 2 && digits(q.operands[1]!) === 1);
  for (const q of all("divide", 4)) assert.ok(q.remainder > 0 && digits(q.operands[0]!) === 2);
  for (const q of all("divide", 5)) assert.ok(digits(q.operands[0]!) === 3 && digits(q.operands[1]!) === 1);
  for (const q of all("divide", 6))
    assert.ok((digits(q.operands[0]!) === 4 && digits(q.operands[1]!) === 1) || (digits(q.operands[0]!) === 3 && digits(q.operands[1]!) === 2));
});

test("mixed sheets use every chosen operation at the level for the class", () => {
  for (const { slug } of GRADES) {
    const ops = operationsForGrade(slug);
    assert.ok(ops.length >= 2, slug);
    const parts = ops.map((op) => ({ op, level: levelForGrade(op, slug)! }));
    for (const seed of SEEDS.slice(0, 10)) {
      const sheet = generateQuestions({ parts, count: 20, wordProblems: true, seed });
      assert.equal(sheet.length, Math.min(20, maxQuestions(parts)), slug);
      for (const op of ops) assert.ok(sheet.some((q) => q.op === op), `${slug} has ${op}`);
      for (const q of sheet) assert.ok(LEVEL_INFO[q.op][q.level].grades.includes(slug), `${slug}: ${q.op} L${q.level}`);
    }
  }
  assert.equal(levelForGrade("divide", "ukg"), null);
});

test("word problems use the question's numbers and read cleanly", () => {
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const sheet of [...sheets(op, level, true)].slice(0, 20))
        for (const q of sheet.filter((x) => x.wordProblem)) {
          const text = q.wordProblem!;
          assert.ok(q.level > 1, "no word problems on picture levels");
          for (const n of q.operands) assert.ok(text.replace(/,/g, "").includes(String(n)), `${text} has ${n}`);
          assert.ok(!/undefined|NaN|\b1 [a-z]+(es|s)\b/.test(text), text);
          assert.ok(text.endsWith("?"), text);
        }
  const sheet = generateQuestions({ parts: [{ op: "add", level: 2 }], count: 20, wordProblems: true, seed: 3 });
  assert.ok(sheet.filter((q) => q.wordProblem).length >= 2);
  assert.ok(sheet.slice(-2).every((q) => q.wordProblem), "word problems come last");
});

test("Generate new sheet repeats at most 5 questions from the sheet before, when the level has enough questions", () => {
  const cases: { name: string; o: Omit<MathsOptions, "seed"> }[] = [];
  for (const op of OPERATIONS)
    for (const level of LEVELS)
      for (const count of [10, 20, 30] as const) cases.push({ name: `${op} L${level} ×${count}`, o: { parts: [{ op, level }], count, wordProblems: true } });
  for (const { slug } of GRADES)
    for (const count of [10, 20, 30] as const)
      cases.push({ name: `mixed ${slug} ×${count}`, o: { parts: operationsForGrade(slug).map((op) => ({ op, level: levelForGrade(op, slug)! })), count, wordProblems: false } });

  for (const { name, o } of cases) {
    const cap = maxQuestions(o.parts, o.tables);
    const n = Math.min(o.count, cap);
    // A level with only `cap` questions must repeat at least 2n − cap of them.
    const allowed = Math.max(MAX_REPEATS, 2 * n - cap);
    for (let seed = 1; seed <= 12; seed++) {
      const before = generateQuestions({ ...o, seed });
      const after = generateQuestions({ ...o, seed: seed + 1000, avoid: before.map(questionKey) });
      assert.equal(after.length, before.length, `${name}: same number of questions`);
      const repeats = repeatedCount(after, before.map(questionKey));
      assert.ok(repeats <= allowed, `${name} seed ${seed}: ${repeats} repeats (allowed ${allowed})`);
      // The same seed and avoid list give the same sheet (so the PDF matches the preview).
      assert.deepEqual(after, generateQuestions({ ...o, seed: seed + 1000, avoid: before.map(questionKey) }));
    }
  }
});
