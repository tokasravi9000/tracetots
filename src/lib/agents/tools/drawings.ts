import { z } from "zod";
import { db } from "@/lib/db";
import { DRAWING_IDEAS, SEASONS } from "@/config/drawing-ideas";
import { loadDrawings } from "@/lib/drawings/data";
import { checkDrawing, svgStrokeWidth } from "@/lib/drawings/checks";
import { flattenPath } from "@/lib/sheets/geometry";
import { buildDrawingPage } from "@/lib/generators/how-to-draw";
import { defineTool } from "../types";

/** What drawings exist, which themes are thin, which festivals are coming, and open suggestions. */
export const getDrawingCoverage = defineTool({
  name: "getDrawingCoverage",
  description: "Existing step drawings per theme and difficulty, festivals and seasons in the next two months (per region), and drawing ideas not made yet. Read-only.",
  permission: "READ",
  input: z.object({ today: z.string().optional() }),
  async run({ today }) {
    const d = today ? new Date(today) : new Date();
    const months = [d.getUTCMonth() + 1, ((d.getUTCMonth() + 1) % 12) + 1, ((d.getUTCMonth() + 2) % 12) + 1];
    const drawings = await loadDrawings(true);
    const tasks = await db.agentTask.findMany({ where: { kind: "NEW_DRAWING" }, select: { key: true } });
    const have = new Set(drawings.map((x) => x.slug));
    const asked = new Set(tasks.map((t) => t.key.replace(/^drawing:/, "")));
    const byTheme: Record<string, number> = {};
    for (const x of drawings) byTheme[x.theme] = (byTheme[x.theme] ?? 0) + 1;
    return {
      byTheme,
      upcoming: SEASONS.filter((s) => s.months.some((m) => months.includes(m))).map((s) => ({ name: s.name, regions: s.regions })),
      ideas: DRAWING_IDEAS.filter((i) => !have.has(i.name) && !asked.has(i.name)),
    };
  },
});

/** Creates a DRAFT task for an admin. It never creates a drawing or a sheet. */
export const createDrawingTask = defineTool({
  name: "createDrawingTask",
  description: "Creates a draft task 'needs new SVG: <name>, <difficulty>' for an admin. Does not create drawings or sheets.",
  permission: "CREATE_DRAFT",
  input: z.object({ name: z.string().regex(/^[a-z0-9-]+$/).max(40), difficulty: z.enum(["EASY", "MEDIUM", "HARD"]), theme: z.string().max(20), why: z.string().max(300) }),
  async run({ name, difficulty, theme, why }, ctx) {
    const t = await db.agentTask.upsert({
      where: { key: `drawing:${name}` },
      update: {},
      create: { agent: ctx.agent, kind: "NEW_DRAWING", key: `drawing:${name}`, title: `Needs new SVG: ${name.replace(/-/g, " ")}, ${difficulty}`, detail: `Theme: ${theme}. ${why}. Draw it from simple shapes (3–8 step layers), upload in Admin → Drawings, then review.`, runId: ctx.runId },
    });
    return { id: t.id, title: t.title };
  },
});

/**
 * Re-checks every drawing (each step adds new lines, nothing cut off, thick enough lines,
 * one matching instruction per step) and that its "steps" sheet keeps every line inside
 * the 12 mm margins on A4 and US Letter, with one panel per step.
 */
export const checkDrawings = defineTool({
  name: "checkDrawings",
  description: "Quality-checks the step drawings and their step sheets: new lines in every step, last panel = full drawing, lines thick enough, nothing cut off, instructions match the steps.",
  permission: "READ",
  input: z.object({}),
  async run() {
    const drawings = await loadDrawings(true);
    const SAFE = (12 * 72) / 25.4;
    const failures: { slug: string; problems: string[] }[] = [];
    for (const d of drawings) {
      const problems = checkDrawing(d, d.instructions, { strokeWidth: svgStrokeWidth(d.svg) }).map((i) => (i.step ? `step ${i.step}: ${i.problem}` : i.problem));
      for (const paper of ["A4", "LETTER"] as const) {
        const doc = buildDrawingPage(d, "steps", paper);
        const badges = doc.items.filter((i) => i.type === "circle" && i.r === 13).length;
        if (badges !== d.steps.length) problems.push(`${paper}: ${badges} step panels for ${d.steps.length} steps`);
        for (const it of doc.items) {
          if (it.type !== "path") continue;
          for (const l of flattenPath(it.d)) {
            if (l.points.some(([x, y]) => it.x + x * it.scale < SAFE - 1 || it.y + y * it.scale < SAFE - 1 || it.x + x * it.scale > doc.width - SAFE + 1 || it.y + y * it.scale > doc.height - SAFE + 1)) {
              problems.push(`${paper}: a line is outside the 12 mm margin (cut off when printed)`);
              break;
            }
          }
        }
      }
      if (problems.length) failures.push({ slug: d.slug, problems: [...new Set(problems)] });
    }
    return { checked: drawings.length, reviewed: drawings.filter((d) => d.reviewed).length, failed: failures.length, failures };
  },
});
