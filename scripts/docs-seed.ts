/**
 * Seeds the admin docs from docs/seed/<group>/*.md (front matter: title, order, parent, autoKey, agentKey)
 * plus one page per worksheet section, built from GENERATORS.
 *
 *   npm run docs:seed
 *
 * Creates missing pages only. A page that already exists is updated ONLY if nobody has edited it
 * since the last seed (its content still matches seedHash). Edited pages are never touched.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { GENERATORS, prepareGenerators } from "@/lib/generators";

type SeedPage = { slug: string; title: string; group: "PROJECT" | "AGENTS"; order: number; parent?: string; autoKey?: string; agentKey?: string; content: string };

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);

function parse(file: string, group: SeedPage["group"]): SeedPage {
  const raw = readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = Object.fromEntries(
    m[1]!.split("\n").filter(Boolean).map((l) => {
      const i = l.indexOf(":");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
  );
  return {
    slug: path.basename(file, ".md"),
    title: meta.title ?? path.basename(file, ".md"),
    group,
    order: (Number(meta.order ?? 0) + 1) * 10, // same spacing the nav uses when reordering
    parent: meta.parent || undefined,
    autoKey: meta.autoKey || undefined,
    agentKey: meta.agentKey || undefined,
    content: m[2]!.trim() + "\n",
  };
}

const CATEGORY = { drawing: "Drawing", tracing: "Tracing", counting: "Counting", puzzles: "Puzzles", skills: "Fine motor skills" } as const;

/** One page per section, describing what the generator actually does. */
function sectionPages(): SeedPage[] {
  // (prepareGenerators() is awaited in main before this runs)
  return GENERATORS.map((g, i) => {
    const combos = g.combos();
    const by = (k: "ageGroup" | "theme" | "difficulty") => [...new Set(combos.map((c) => c[k]))].join(", ");
    const sample = g.spec(combos[0]!);
    return {
      slug: `section-${g.section}`,
      title: `${i + 1}. ${g.name}`,
      group: "PROJECT",
      order: (i + 1) * 10,
      parent: "worksheets-generators",
      content: `## Summary

${g.description}

| | |
|---|---|
| Section slug | \`${g.section}\` |
| Activity | ${CATEGORY[g.category]} (\`${g.category}\`) |
| Subject | \`${g.subject}\` |
| Code | \`src/lib/generators/\` (exported as part of \`GENERATORS\`, position ${i + 1}) |
| Target for the first bulk run | ${g.target} |
| Unique combinations available | ${combos.length} |
| Age groups | ${by("ageGroup")} |
| Themes | ${by("theme")} |
| Difficulties | ${by("difficulty")} |

Example title: “${sample.title}”. Skills: ${sample.skills.join(", ")}.

## Notes

- Premium rules for this section: see \`isPremiumSheet\` in \`src/lib/generators/premium.ts\`.
- TODO: add anything a new developer should know about this generator.
`,
    };
  });
}

async function main() {
  const root = path.join(process.cwd(), "docs/seed");
  const pages: SeedPage[] = [];
  for (const [dir, group] of [["project", "PROJECT"], ["agents", "AGENTS"]] as const)
    for (const f of readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".md")).sort())
      pages.push(parse(path.join(root, dir, f), group));
  await prepareGenerators();
  pages.push(...sectionPages());

  let created = 0, updated = 0, kept = 0;
  // Parents first, so children can link to them.
  pages.sort((a, b) => Number(Boolean(a.parent)) - Number(Boolean(b.parent)));
  for (const p of pages) {
    const seedHash = hash(p.title + "\n" + p.content);
    const parentId = p.parent ? (await db.docPage.findUnique({ where: { slug: p.parent }, select: { id: true } }))?.id ?? null : null;
    const existing = await db.docPage.findUnique({ where: { slug: p.slug } });
    if (!existing) {
      await db.docPage.create({
        data: {
          slug: p.slug, title: p.title, group: p.group, order: p.order, parentId, autoKey: p.autoKey, agentKey: p.agentKey, content: p.content, seedHash,
          revisions: { create: { title: p.title, content: p.content, note: "Created by docs:seed" } },
        },
      });
      created++;
      continue;
    }
    const untouched = existing.seedHash && hash(existing.title + "\n" + existing.content) === existing.seedHash;
    if (untouched && existing.seedHash !== seedHash) {
      await db.docPage.update({
        where: { id: existing.id },
        data: { title: p.title, content: p.content, autoKey: p.autoKey ?? null, agentKey: p.agentKey ?? null, seedHash, revisions: { create: { title: p.title, content: p.content, note: "Updated by docs:seed (page had no manual edits)" } } },
      });
      updated++;
    } else kept++;
  }
  console.log(`Docs: ${created} created, ${updated} refreshed (unedited), ${kept} left as they are.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
