"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { GENERATORS } from "@/lib/generators";
import { createJob, planJob, type JobOptions } from "@/lib/generation/runner";

const SECTION_SLUGS = GENERATORS.map((g) => g.section) as [string, ...string[]];

const generationSchema = z.object({
  sections: z.array(z.enum(SECTION_SLUGS)).min(1, "Pick at least one section."),
  ageGroup: z.enum(["all", "3-4", "4-5", "5-6"]),
  count: z.union([z.literal("target"), z.number().int().min(1).max(500)]),
  themes: z.array(z.string().max(20)).max(10),
  publish: z.boolean(),
});
export type GenerationInput = z.infer<typeof generationSchema>;

const toOptions = (d: GenerationInput): JobOptions => ({
  sections: d.sections,
  ageGroups: d.ageGroup === "all" ? [] : [d.ageGroup],
  themes: d.themes,
  countPerSection: d.count,
  publish: d.publish,
});

async function admin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}

export type Estimate = {
  ok: true;
  total: number;
  minutes: number;
  short: { section: string; name: string; planned: number; wanted: number; reason: string }[];
};

/** "This will create about 250 sheets, ~1 minute". Also says which sections can't reach the count. */
export async function estimateGenerationAction(input: unknown): Promise<Estimate | { ok: false; message: string }> {
  if (!(await admin())) return { ok: false, message: "Only admins can do that." };
  const parsed = generationSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: z.flattenError(parsed.error).fieldErrors.sections?.[0] ?? "Check the options." };
  const { plan, perSection, estimateSeconds } = await planJob(toOptions(parsed.data));
  const short = Object.entries(perSection)
    .filter(([, v]) => v.planned < (parsed.data.count === "target" ? v.target - v.alreadyMade : v.target))
    .map(([section, v]) => ({
      section,
      name: GENERATORS.find((g) => g.section === section)!.name,
      planned: v.planned,
      wanted: parsed.data.count === "target" ? Math.max(0, v.target - v.alreadyMade) : v.target,
      reason: `${v.available - v.alreadyMade} new combinations left (${v.alreadyMade} already made)`,
    }));
  return { ok: true, total: plan.length, minutes: Math.max(1, Math.ceil(estimateSeconds / 60)), short };
}

export async function startGenerationAction(
  input: unknown,
): Promise<{ ok: true; jobId: string } | { ok: false; message: string }> {
  const user = await admin();
  if (!user) return { ok: false, message: "Only admins can do that." };
  const parsed = generationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the options and try again." };
  const { job } = await createJob(toOptions(parsed.data), user.id);
  return { ok: true, jobId: job.id };
}

/** One click for the first run: every section up to its target, published. */
export async function seedLibraryAction(): Promise<{ ok: true; jobId: string } | { ok: false; message: string }> {
  const user = await admin();
  if (!user) return { ok: false, message: "Only admins can do that." };
  const { job } = await createJob(
    { sections: SECTION_SLUGS, ageGroups: [], themes: [], countPerSection: "target", publish: true },
    user.id,
  );
  return { ok: true, jobId: job.id };
}
