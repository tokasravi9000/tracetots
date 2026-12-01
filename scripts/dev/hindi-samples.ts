import "dotenv/config";
import { writeFileSync, mkdirSync } from "node:fs";
import { db } from "@/lib/db";
import { GENERATORS, HINDI_SECTIONS, prepareGenerators, runGenerator } from "@/lib/generators";

const OUT = process.argv[2]!;
const pickIdx: Record<string, number[]> = {
  "hindi-swar": [0, 13], "hindi-vyanjan": [0, 66], "hindi-letter-picture": [0, 20], "hindi-matra": [5],
  "hindi-barakhadi": [0], "hindi-words": [0, 30], "hindi-matching": [0, 30], "hindi-missing-letter": [0, 15],
  "hindi-numbers": [2, 25, 45], "hindi-colouring": [3],
};
async function main() {
  mkdirSync(OUT, { recursive: true });
  const gens = GENERATORS.filter((g) => HINDI_SECTIONS.includes(g.section));
  await prepareGenerators(gens);
  let total = 0;
  for (const g of gens) {
    const combos = g.combos();
    total += combos.length;
    console.log(g.section.padEnd(22), combos.length);
    for (const i of pickIdx[g.section] ?? [0]) {
      const c = combos[Math.min(i, combos.length - 1)]!;
      const s = await runGenerator(g, c);
      writeFileSync(`${OUT}/${g.section}-${i}.png`, s.previewPng);
      writeFileSync(`${OUT}/${g.section}-${i}.pdf`, s.pdf);
      console.log("   ", s.title, "|", s.subtitle, "| reviewed:", s.reviewed, "| slug:", s.slug);
    }
  }
  console.log("TOTAL", total);
}
main().finally(() => db.$disconnect());
