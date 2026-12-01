/**
 * Bulk worksheet generation from the terminal.
 *
 *   npm run generate:bulk -- --all                      # every section, up to its target (≈1,090 sheets)
 *   npm run generate:bulk -- --all --count=25           # 25 new sheets per section
 *   npm run generate:bulk -- --hindi --count=999        # every Hindi sheet (they wait for review until the word lists are reviewed)
 *   npm run generate:bulk -- --sections=mazes,patterns --ages=5-6 --themes=animals,fruits --review
 *
 *   npm run generate:bulk -- --how-to-draw             # every format of every drawing (unreviewed drawings wait for review)
 *   npm run generate:bulk -- --skills                  # the 10 fine-motor / life-skills sections (~410 sheets)
 * Options: --all | --hindi | --skills | --sections=a,b  --ages=3-4,4-5,5-6  --themes=...  --count=N (default: each section's target)
 *          --review (send to the review queue instead of publishing)  --batch=20
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { GENERATORS, HINDI_SECTIONS, SKILL_SECTIONS, prepareGenerators } from "@/lib/generators";
import { createJob, processNextBatch } from "@/lib/generation/runner";
import type { AgeGroup } from "@/lib/generators/types";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k!, v ?? "true"];
  }),
);
const list = (v?: string) =>
  v
    ? v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

async function main() {
  const sections = args.all
    ? GENERATORS.map((g) => g.section)
    : args.hindi
      ? HINDI_SECTIONS
      : args.skills
        ? SKILL_SECTIONS
        : args["how-to-draw"]
          ? ["how-to-draw"]
          : list(args.sections);
  if (!sections.length) {
    console.log("Choose sections: --all, --hindi (all Hindi sections), --skills (fine motor + life skills) or --sections=" + GENERATORS.map((g) => g.section).join(","));
    process.exit(1);
  }
  const unknown = sections.filter((s) => !GENERATORS.some((g) => g.section === s));
  if (unknown.length) throw new Error(`Unknown sections: ${unknown.join(", ")}`);
  const admin = await db.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });

  const { job, perSection } = await createJob(
    {
      sections,
      ageGroups: list(args.ages) as AgeGroup[],
      themes: list(args.themes),
      countPerSection: args.count ? Number(args.count) : "target",
      publish: !args.review,
    },
    admin?.id ?? null,
  );
  console.log(`Job ${job.id}: ${job.total} sheets planned (${args.review ? "review queue" : "publish"})`);
  const started = Date.now();
  let current = job;
  while (current.status === "QUEUED" || current.status === "RUNNING") {
    const { job: next } = await processNextBatch(job.id, Number(args.batch ?? 20));
    if (!next) break;
    current = next;
    const pct = current.total ? Math.round((current.progress / current.total) * 100) : 100;
    process.stdout.write(
      `\r  ${pct}%  ${current.progress}/${current.total}  created ${current.created}  skipped ${current.skipped}  failed ${current.failed}   `,
    );
  }
  console.log(`\n${current.status} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  for (const line of current.log.filter((l) => l.startsWith("✗")).slice(-20)) console.log("  " + line);

  // Report: published + pending per section vs target.
  await prepareGenerators();
  const counts = await db.worksheet.groupBy({ by: ["sectionId"], _count: true, where: { section: { isNot: null } } });
  const sectionsDb = await db.section.findMany({ select: { id: true, slug: true } });
  console.log("\nSection                 sheets  target  combinations available");
  for (const g of GENERATORS) {
    const id = sectionsDb.find((s) => s.slug === g.section)?.id;
    const n = counts.find((c) => c.sectionId === id)?._count ?? 0;
    const flag = n < g.target ? "  ← below target" : "";
    console.log(
      `${g.name.padEnd(24)}${String(n).padStart(6)}${String(g.target).padStart(8)}${String(perSection[g.section]?.available ?? g.combos().length).padStart(10)}${flag}`,
    );
  }
  console.log("\nRestart `npm run dev` so cached pages show the new sheets.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
