import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { GENERATORS } from "./index";

/** Site taxonomy. Upserted by the seed and before every generation job (idempotent). */
export const GRADES = [
  {
    slug: "3-4",
    name: "Age 3–4",
    minAge: 3,
    maxAge: 4,
    labels: { default: "Nursery", IN: "Nursery", GB: "Nursery", US: "Preschool", AU: "Kindy", PL: "Przedszkole" },
  },
  {
    slug: "4-5",
    name: "Age 4–5",
    minAge: 4,
    maxAge: 5,
    labels: { default: "LKG", IN: "LKG", GB: "Reception", US: "Pre-K", AU: "Pre-school", PL: "Przedszkole" },
  },
  {
    slug: "5-6",
    name: "Age 5–6",
    minAge: 5,
    maxAge: 6,
    labels: { default: "UKG", IN: "UKG", GB: "Year 1", US: "Kindergarten", AU: "Foundation", PL: "Zerówka" },
  },
];

export const AGE_GROUP_NAMES: Record<string, string> = {
  "3-4": "Nursery (3–4)",
  "4-5": "LKG (4–5)",
  "5-6": "UKG (5–6)",
};

export const SUBJECTS = [
  { slug: "literacy", name: "Letters & words" },
  { slug: "numeracy", name: "Numbers & maths" },
  { slug: "art-motor", name: "Art & pencil skills" },
  { slug: "life-skills", name: "Feelings & life skills" },
];

export const CATEGORIES = [
  {
    slug: "drawing",
    name: "Drawing & colouring",
    tint: "colouring",
    description: "Colouring pages, colour by number and shapes to trace and colour.",
  },
  {
    slug: "tracing",
    name: "Letter tracing",
    tint: "tracing",
    description: "Letters with start dots and arrows, plus pre-writing lines that come before letters.",
  },
  {
    slug: "counting",
    name: "Counting & maths",
    tint: "counting",
    description: "Numbers to trace, pictures to count, and first sums up to 10.",
  },
  {
    slug: "skills",
    name: "Fine motor skills",
    tint: "colouring",
    description: "Cutting, cut and paste, dot markers, playdough, lacing, folding and life skills.",
  },
  {
    slug: "puzzles",
    name: "Puzzles",
    tint: "puzzles",
    description: "Mazes, dot-to-dot, matching and what-comes-next patterns.",
  },
];

export const SKILLS: [string, string][] = [
  ["pencil-control", "Pencil control"],
  ["letter-formation", "Writing letters"],
  ["letter-recognition", "Knowing letters"],
  ["number-formation", "Writing numbers"],
  ["number-recognition", "Knowing numbers"],
  ["counting", "Counting"],
  ["comparing", "More and fewer"],
  ["shapes", "Shapes"],
  ["colours", "Colours"],
  ["creativity", "Drawing & imagination"],
  ["problem-solving", "Problem solving"],
  ["patterns", "Patterns"],
  ["addition", "Adding"],
  ["subtraction", "Taking away"],
  ["fine-motor", "Fine motor"],
  ["scissor-skills", "Cutting"],
  ["colouring-in", "Colouring in the lines"],
  ["hand-strength", "Hand strength"],
  ["sequencing", "Sequencing"],
  ["feelings", "Feelings"],
  ["life-skills", "Everyday skills"],
];

export async function ensureTaxonomy(db: PrismaClient) {
  for (const [i, g] of GRADES.entries()) {
    const grade = await db.grade.upsert({
      where: { slug: g.slug },
      update: { name: g.name, minAge: g.minAge, maxAge: g.maxAge, sortOrder: i },
      create: { slug: g.slug, name: g.name, stage: "EARLY_YEARS", minAge: g.minAge, maxAge: g.maxAge, sortOrder: i },
    });
    for (const [region, label] of Object.entries(g.labels)) {
      await db.gradeLabel.upsert({
        where: { gradeId_region: { gradeId: grade.id, region } },
        update: { label },
        create: { gradeId: grade.id, region, label },
      });
    }
  }
  for (const [i, s] of SUBJECTS.entries()) {
    await db.subject.upsert({
      where: { slug: s.slug },
      update: { name: s.name, sortOrder: i },
      create: { ...s, sortOrder: i },
    });
  }
  const categoryIds = new Map<string, string>();
  for (const [i, c] of CATEGORIES.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      update: { ...c, sortOrder: i },
      create: { ...c, sortOrder: i },
    });
    categoryIds.set(c.slug, row.id);
  }
  for (const [slug, name] of SKILLS)
    await db.skill.upsert({ where: { slug }, update: { name }, create: { slug, name } });
  for (const [i, g] of GENERATORS.entries()) {
    await db.section.upsert({
      where: { slug: g.section },
      update: { name: g.name, nativeName: g.nativeName ?? null, language: g.language ?? "en", description: g.description, categoryId: categoryIds.get(g.category)!, sortOrder: i },
      create: {
        slug: g.section,
        name: g.name,
        nativeName: g.nativeName ?? null,
        language: g.language ?? "en",
        description: g.description,
        categoryId: categoryIds.get(g.category)!,
        sortOrder: i,
      },
    });
  }
}
