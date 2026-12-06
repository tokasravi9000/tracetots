/**
 * Short, child-friendly word problems with Indian names and things (mangoes, laddoos, rupees).
 * English only for now. Each story uses exactly the numbers of its question, so the
 * answer key stays the same. No he/she: every sentence repeats the name.
 */
import { pickOne, type Rand } from "./random";
import type { Question } from "./generate";

const NAMES = ["Aarav", "Meera", "Kabir", "Ananya", "Ishaan", "Diya", "Vihaan", "Saanvi", "Arjun", "Riya", "Kavya", "Rohan", "Zara", "Aditya", "Fatima", "Simran"];
/** [one, many] */
const THINGS: [string, string][] = [
  ["mango", "mangoes"],
  ["laddoo", "laddoos"],
  ["banana", "bananas"],
  ["marble", "marbles"],
  ["pencil", "pencils"],
  ["sticker", "stickers"],
  ["flower", "flowers"],
  ["book", "books"],
];
const PACKS: [string, string][] = [
  ["box", "boxes"],
  ["basket", "baskets"],
  ["bag", "bags"],
  ["plate", "plates"],
];

/** 45230 → "45,230"; 123456 → "1,23,456" (Indian grouping). */
const num = (n: number) => n.toLocaleString("en-IN");
const rs = (n: number) => `₹${num(n)}`;
const count = (n: number, [one, many]: [string, string]) => `${num(n)} ${n === 1 ? one : many}`;

function twoNames(rand: Rand) {
  const a = pickOne(rand, NAMES);
  let b = pickOne(rand, NAMES);
  while (b === a) b = pickOne(rand, NAMES);
  return [a, b] as const;
}

/** The story version of a question, or null when there isn't a natural one (e.g. picture questions). */
export function wordProblem(q: Question, rand: Rand): string | null {
  const [a, b, c] = q.operands as [number, number, number | undefined];
  const [p1, p2] = twoNames(rand);
  const thing = pickOne(rand, THINGS);
  const small = Math.max(...q.operands) < 100;

  switch (q.op) {
    case "add":
      if (c !== undefined) return `A school library got ${count(a, ["book", "books"])} in June, ${num(b)} in July and ${num(c)} in August. How many books did it get in all?`;
      if (small) return `${p1} has ${count(a, thing)}. ${p2} gives ${p1} ${num(b)} more. How many ${thing[1]} does ${p1} have now?`;
      return `${p1}'s family saved ${rs(a)} in one month and ${rs(b)} the next month. How much money did they save in all?`;
    case "subtract":
      if (small) return `${p1} had ${count(a, thing)}. ${p1} gave ${num(b)} to ${p2}. How many ${thing[1]} does ${p1} have left?`;
      return `${p1}'s family had ${rs(a)}. They spent ${rs(b)} at the market. How much money is left?`;
    case "multiply": {
      const pack = pickOne(rand, PACKS);
      if (small && q.level <= 4) return `There ${b === 1 ? "is" : "are"} ${count(b, pack)} with ${count(a, thing)} in each. How many ${thing[1]} are there in all?`;
      return `One school bag costs ${rs(a)}. How much do ${num(b)} school bags cost?`;
    }
    case "divide": {
      const left = q.remainder ? ", and how many are left over" : "";
      if (b < 10) return `${p1} shares ${count(a, thing)} equally among ${num(b)} friends. How many ${thing[1]} does each friend get${left}?`;
      return `${num(a)} children stand in ${num(b)} equal lines for the school assembly. How many children are in each line${q.remainder ? ", and how many are left over" : ""}?`;
    }
  }
}
