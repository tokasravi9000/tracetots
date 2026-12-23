import "server-only";
import { THEMES } from "@/lib/art/library";
import { db } from "@/lib/db";
import { storage, storageKeys } from "@/lib/storage";
import { GENERATORS, generatorFor, prepareGenerators, runGenerator } from "@/lib/generators";
import { comboHash } from "@/lib/generators/common";
import { isPremiumSheet } from "@/lib/generators/premium";
import { ensureTaxonomy } from "@/lib/generators/taxonomy";
import type { AgeGroup, GenerateInput } from "@/lib/generators/types";
import type { GenerationJob } from "@/generated/prisma/client";

/**
 * Bulk generation runs as a GenerationJob processed in batches of 20.
 * Batches are driven by the cron route, the admin progress page, or the CLI.
 */

export const BATCH_SIZE = 20;
/** Measured locally: ~0.15 s per sheet (2 PDFs + preview + upload). Used for estimates only. */
export const SECONDS_PER_SHEET = 0.2;

export type PlanEntry = { section: string; hash: string; input: GenerateInput };
export type JobOptions = {
  sections: string[];
  ageGroups: AgeGroup[]; // empty = all
  themes: string[]; // empty = all
  /** Per section; "target" = each section's own target. */
  countPerSection: number | "target";
  publish: boolean;
};

/** Picture themes a job can be limited to (inputs with other themes, like "letters", always pass). */
const ALL_THEMES = new Set<string>(THEMES);

/** Works out which sheets a job would make, skipping combinations that already exist. */
export async function planJob(opts: JobOptions) {
  await prepareGenerators(GENERATORS.filter((g) => opts.sections.includes(g.section)));
  const existing = new Set(
    (await db.worksheet.findMany({ where: { generationHash: { not: null } }, select: { generationHash: true } })).map(
      (w) => w.generationHash!,
    ),
  );
  const plan: PlanEntry[] = [];
  const perSection: Record<string, { available: number; planned: number; target: number; alreadyMade: number }> = {};

  for (const gen of GENERATORS.filter((g) => opts.sections.includes(g.section))) {
    const want = opts.countPerSection === "target" ? gen.target : opts.countPerSection;
    const candidates = gen
      .combos()
      .filter((input) => !opts.themes.length || !ALL_THEMES.has(input.theme) || opts.themes.includes(input.theme))
      .filter(
        (input) =>
          !opts.ageGroups.length ||
          gen
            .spec(input)
            .grades.concat(input.ageGroup)
            .some((g) => opts.ageGroups.includes(g)),
      )
      .map((input) => ({ section: gen.section, input, hash: comboHash(gen.section, input) }));
    const fresh = candidates.filter((c) => !existing.has(c.hash));
    // Hash order = a stable shuffle, so a partial run gets a good mix of variants.
    fresh.sort((a, b) => a.hash.localeCompare(b.hash));
    const already = candidates.length - fresh.length;
    const take = opts.countPerSection === "target" ? Math.max(0, want - already) : want;
    const chosen = fresh.slice(0, take);
    plan.push(...chosen);
    perSection[gen.section] = {
      available: candidates.length,
      planned: chosen.length,
      target: want,
      alreadyMade: already,
    };
  }
  return { plan, perSection, estimateSeconds: Math.ceil(plan.length * SECONDS_PER_SHEET) };
}

export async function createJob(opts: JobOptions, createdById: string | null) {
  await ensureTaxonomy(db);
  const { plan, perSection } = await planJob(opts);
  const job = await db.generationJob.create({
    data: {
      sections: opts.sections,
      ageGroups: opts.ageGroups,
      themes: opts.themes,
      countPerSection: opts.countPerSection === "target" ? 0 : opts.countPerSection,
      publish: opts.publish,
      plan: plan as unknown as object,
      total: plan.length,
      status: plan.length ? "QUEUED" : "DONE",
      finishedAt: plan.length ? null : new Date(),
      log: [
        `Planned ${plan.length} sheets: ${Object.entries(perSection)
          .map(([s, v]) => `${s} ${v.planned}`)
          .join(", ")}`,
      ],
      createdById,
    },
  });
  return { job, perSection };
}

/** Atomically claims a job (a specific one, or the oldest unfinished) for 2 minutes. */
async function claimJob(jobId?: string): Promise<GenerationJob | null> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE "GenerationJob" SET
      "lockedUntil" = now() + interval '2 minutes',
      "status" = 'RUNNING',
      "startedAt" = COALESCE("startedAt", now())
    WHERE "id" = (
      SELECT "id" FROM "GenerationJob"
      WHERE "status" IN ('QUEUED', 'RUNNING')
        AND ("lockedUntil" IS NULL OR "lockedUntil" < now())
        AND (${jobId ?? null}::text IS NULL OR "id" = ${jobId ?? null})
      ORDER BY "createdAt" ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"`;
  if (!rows[0]) return null;
  return db.generationJob.findUnique({ where: { id: rows[0].id } });
}

async function uniqueSlug(slug: string) {
  let candidate = slug;
  for (let i = 2; await db.worksheet.findUnique({ where: { slug: candidate }, select: { id: true } }); i++)
    candidate = `${slug}-${i}`;
  return candidate;
}

/** Generates one planned sheet and saves files + row. Returns "created" or "skipped". */
async function makeSheet(entry: PlanEntry, job: GenerationJob) {
  if (await db.worksheet.findUnique({ where: { generationHash: entry.hash }, select: { id: true } }))
    return "skipped" as const;
  const gen = generatorFor(entry.section);
  if (!gen) throw new Error(`Unknown section ${entry.section}`);
  const sheet = await runGenerator(gen, entry.input);

  const [category, subject, section] = await Promise.all([
    db.category.findUniqueOrThrow({ where: { slug: sheet.category }, select: { id: true } }),
    db.subject.findUniqueOrThrow({ where: { slug: sheet.subject }, select: { id: true } }),
    db.section.findUniqueOrThrow({ where: { slug: sheet.section }, select: { id: true } }),
  ]);
  const ws = await db.worksheet.create({
    data: {
      title: sheet.title,
      subtitle: sheet.subtitle,
      language: sheet.language,
      script: sheet.script,
      slug: await uniqueSlug(sheet.slug),
      description: sheet.description,
      difficulty: sheet.difficulty,
      pageCount: sheet.pageCount,
      // Sheets made from unreviewed content (e.g. Hindi word lists) always wait for review.
      status: job.publish && sheet.reviewed ? "PUBLISHED" : "PENDING_REVIEW",
      publishedAt: job.publish && sheet.reviewed ? new Date() : null,
      source: "TEMPLATE",
      isPremium: isPremiumSheet(entry.section, entry.input, sheet.comboHash),
      generationHash: sheet.comboHash,
      generationParams: sheet.params as object,
      generationJobId: job.id,
      createdById: job.createdById,
      categoryId: category.id,
      subjectId: subject.id,
      sectionId: section.id,
      previewImageKey: "pending",
      grades: { connect: sheet.ageGroup.map((slug) => ({ slug })) },
      skills: { connect: sheet.skill.map((slug) => ({ slug })) },
      tags: {
        connectOrCreate: sheet.tags.map((t) => ({
          where: { slug: t },
          create: { slug: t, name: t.replace(/-/g, " ") },
        })),
      },
    },
    select: { id: true },
  });
  try {
    const previewKey = storageKeys.worksheetPreview(ws.id, "png");
    await Promise.all([
      storage.put(storageKeys.worksheetPdf(ws.id, "A4"), sheet.pdf, { contentType: "application/pdf" }),
      storage.put(storageKeys.worksheetPdf(ws.id, "LETTER"), sheet.pdfLetter, { contentType: "application/pdf" }),
      storage.put(previewKey, sheet.previewPng, { contentType: "image/png" }),
    ]);
    await db.$transaction([
      db.worksheetFile.createMany({
        data: [
          {
            worksheetId: ws.id,
            paperSize: "A4",
            fileKey: storageKeys.worksheetPdf(ws.id, "A4"),
            sizeBytes: sheet.pdf.byteLength,
          },
          {
            worksheetId: ws.id,
            paperSize: "LETTER",
            fileKey: storageKeys.worksheetPdf(ws.id, "LETTER"),
            sizeBytes: sheet.pdfLetter.byteLength,
          },
        ],
      }),
      db.worksheet.update({
        where: { id: ws.id },
        data: { previewImageKey: previewKey, previewWidth: sheet.previewWidth, previewHeight: sheet.previewHeight },
      }),
    ]);
  } catch (e) {
    // Don't leave a half-saved sheet behind.
    await db.worksheet.delete({ where: { id: ws.id } }).catch(() => {});
    throw e;
  }
  return "created" as const;
}

export type BatchResult = { job: GenerationJob | null; processed: number; busy: boolean };

/**
 * Processes the next batch of a job. One bad sheet is logged and skipped;
 * the job only fails if something outside a single sheet breaks.
 */
export async function processNextBatch(jobId?: string, size = BATCH_SIZE): Promise<BatchResult> {
  const job = await claimJob(jobId);
  if (!job) {
    const current = jobId ? await db.generationJob.findUnique({ where: { id: jobId } }) : null;
    return {
      job: current,
      processed: 0,
      busy: Boolean(current && (current.status === "RUNNING" || current.status === "QUEUED")),
    };
  }
  const plan = job.plan as unknown as PlanEntry[];
  const slice = plan.slice(job.progress, job.progress + size);
  let created = 0,
    skipped = 0,
    failed = 0;
  const log: string[] = [];
  try {
    for (const entry of slice) {
      try {
        const result = await makeSheet(entry, job);
        if (result === "created") created++;
        else skipped++;
      } catch (e) {
        failed++;
        log.push(
          `✗ ${entry.section} ${entry.input.variant} (${entry.input.theme}, ${entry.input.ageGroup}): ${(e as Error).message.slice(0, 160)}`,
        );
      }
    }
    const progress = job.progress + slice.length;
    const done = progress >= job.total;
    const updated = await db.generationJob.update({
      where: { id: job.id },
      data: {
        progress,
        created: { increment: created },
        skipped: { increment: skipped },
        failed: { increment: failed },
        log: [
          ...job.log,
          ...log,
          ...(done
            ? [
                `Finished: ${job.created + created} created, ${job.skipped + skipped} skipped, ${job.failed + failed} failed.`,
              ]
            : []),
        ].slice(-200),
        status: done ? "DONE" : "RUNNING",
        finishedAt: done ? new Date() : null,
        lockedUntil: null,
      },
    });
    return { job: updated, processed: slice.length, busy: false };
  } catch (e) {
    const updated = await db.generationJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        lockedUntil: null,
        log: [...job.log, `Job failed: ${(e as Error).message}`].slice(-200),
      },
    });
    return { job: updated, processed: 0, busy: false };
  }
}

/** Public, client-safe view of a job. */
export function jobSummary(job: GenerationJob) {
  return {
    id: job.id,
    status: job.status,
    total: job.total,
    progress: job.progress,
    created: job.created,
    skipped: job.skipped,
    failed: job.failed,
    publish: job.publish,
    sections: job.sections,
    log: job.log.slice(-12),
    createdAt: job.createdAt.toISOString(),
    startedAt: job.startedAt?.toISOString() ?? null,
    finishedAt: job.finishedAt?.toISOString() ?? null,
  };
}
export type JobSummary = ReturnType<typeof jobSummary>;

/** Queues an exact list of combinations (used by the billing seed for pack-only sheets). */
export async function createJobForInputs(section: string, inputs: GenerateInput[], publish: boolean, createdById: string | null) {
  await ensureTaxonomy(db);
  const existing = new Set(
    (await db.worksheet.findMany({ where: { generationHash: { not: null } }, select: { generationHash: true } })).map((w) => w.generationHash!),
  );
  const plan: PlanEntry[] = inputs.map((input) => ({ section, input, hash: comboHash(section, input) })).filter((p) => !existing.has(p.hash));
  return db.generationJob.create({
    data: { sections: [section], ageGroups: [], themes: [], countPerSection: plan.length, publish, plan: plan as unknown as object, total: plan.length, status: plan.length ? "QUEUED" : "DONE", log: [`Planned ${plan.length} exact sheets for ${section}`], createdById },
  });
}
