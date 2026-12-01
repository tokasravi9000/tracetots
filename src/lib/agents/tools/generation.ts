import { z } from "zod";
import { db } from "@/lib/db";
import { GENERATORS } from "@/lib/generators";
import { createJob } from "@/lib/generation/runner";
import { defineTool } from "../types";

/**
 * Queues a generation job: up to `perSection` NEW sheets in every section (only
 * combinations that don't exist yet). The sheets go to the review queue: agents never
 * publish. The job is processed in batches by /api/cron/generate (every minute).
 */
export const queueNewSheets = defineTool({
  name: "queueNewSheets",
  description: "Plans up to N new sheets per section (never duplicates) as a generation job. The sheets wait in the review queue; nothing is published.",
  permission: "CREATE_DRAFT",
  input: z.object({ perSection: z.number().int().min(1).max(100), sections: z.array(z.string()).optional() }),
  async run({ perSection, sections }, ctx) {
    const busy = await db.generationJob.findFirst({ where: { status: { in: ["QUEUED", "RUNNING"] } }, select: { id: true, progress: true, total: true } });
    if (busy) return { skipped: true, reason: `job ${busy.id} is still running (${busy.progress}/${busy.total})`, total: 0, perSection: {} };
    const chosen = (sections?.length ? sections : GENERATORS.map((g) => g.section)).filter((s) => GENERATORS.some((g) => g.section === s));
    const { job, perSection: plan } = await createJob({ sections: chosen, ageGroups: [], themes: [], countPerSection: perSection, publish: false }, ctx.userId ?? null);
    return {
      skipped: false,
      jobId: job.id,
      total: job.total,
      perSection: Object.fromEntries(Object.entries(plan).map(([s, p]) => [s, p.planned])),
      exhausted: Object.entries(plan).filter(([, p]) => p.planned === 0).map(([s]) => s),
    };
  },
});
