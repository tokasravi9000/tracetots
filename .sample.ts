import { writeFileSync, mkdirSync } from "node:fs";
import { GENERATORS, runGenerator } from "@/lib/generators";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
async function main() {
  for (const g of GENERATORS) {
    const combos = g.combos();
    const pickIdx = [0, Math.floor(combos.length / 2)];
    console.log(g.section.padEnd(18), "combos:", String(combos.length).padStart(4), "target:", g.target);
    for (const i of pickIdx) {
      const c = combos[i];
      if (!c) continue;
      const t = Date.now();
      try {
        const s = await runGenerator(g, c);
        writeFileSync(`${out}/${g.section}-${i}.png`, s.previewPng);
        console.log("   ✓", s.title, `${Date.now() - t}ms`);
      } catch (e) {
        console.log("   ✗", c.variant, (e as Error).message);
      }
    }
  }
}
main();
