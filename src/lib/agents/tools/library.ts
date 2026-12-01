import { z } from "zod";
import { db } from "@/lib/db";
import { defineTool } from "../types";

/** How many published sheets there are per section and age group, and what is waiting for review. */
export const getLibraryStats = defineTool({
  name: "getLibraryStats",
  description: "Counts of published worksheets per section (with its language: en, hi) and per age group, plus how many drafts wait for review. Use it to find thin areas of the library.",
  permission: "READ",
  input: z.object({}),
  async run() {
    const [sections, grades, pending] = await Promise.all([
      db.section.findMany({ select: { slug: true, name: true, language: true, _count: { select: { worksheets: { where: { status: "PUBLISHED" } } } } }, orderBy: { sortOrder: "asc" } }),
      db.grade.findMany({ select: { slug: true, name: true, _count: { select: { worksheets: { where: { status: "PUBLISHED" } } } } }, orderBy: { sortOrder: "asc" } }),
      db.worksheet.count({ where: { status: "PENDING_REVIEW" } }),
    ]);
    return {
      sections: sections.map((s) => ({ section: s.slug, name: s.name, language: s.language, published: s._count.worksheets })),
      ageGroups: grades.map((g) => ({ ageGroup: g.slug, name: g.name, published: g._count.worksheets })),
      pendingReview: pending,
    };
  },
});
