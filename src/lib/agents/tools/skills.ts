import { z } from "zod";
import { db } from "@/lib/db";
import { generatorFor, prepareGenerators } from "@/lib/generators";
import type { GenerateInput } from "@/lib/generators/types";
import { defineTool } from "../types";

/**
 * Rebuilds published fine-motor sheets from their saved parameters and runs each section's
 * quality rules (cut lines ≥ 2 mm, 15 mm from the edge, safety note present) on A4 and Letter.
 */
export const checkSkillSheets = defineTool({
  name: "checkSkillSheets",
  description: "Re-checks published skill sheets (cutting, cut and paste, lacing, puzzles, folding): cut lines thick enough, inside the safe margins, safety note present. Returns the sheets that fail.",
  permission: "READ",
  input: z.object({ limit: z.number().int().min(1).max(1000).default(500) }),
  async run({ limit }) {
    await prepareGenerators();
    const sheets = await db.worksheet.findMany({
      where: { status: "PUBLISHED", category: { slug: "skills" }, section: { slug: { not: "workbooks" } } },
      select: { slug: true, generationParams: true },
      take: limit,
    });
    const failures: { slug: string; problems: string[] }[] = [];
    let checked = 0;
    for (const s of sheets) {
      const p = s.generationParams as (GenerateInput & { section: string }) | null;
      const gen = p ? generatorFor(p.section) : undefined;
      if (!gen?.check || !p) continue;
      checked++;
      const spec = gen.spec(p);
      const problems = (["A4", "LETTER"] as const).flatMap((paper) => gen.check!(spec.build(paper)).map((x) => `${paper}: ${x}`));
      if (problems.length) failures.push({ slug: s.slug, problems });
    }
    return { checked, failures: failures.slice(0, 50), failed: failures.length };
  },
});
