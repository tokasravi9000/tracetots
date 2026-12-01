import type { AgentDef } from "./types";

type Stats = { sections: { name: string; published: number }[]; pendingReview: number };

/**
 * Every agent, in the order shown in /admin/agents. Later phases add the content,
 * quality-check, planner, teacher, marketing and help-desk agents here.
 */
const selfCheck: AgentDef = {
  key: "self-check",
  name: "Self-check",
  description: "Checks that the agent framework, tool registry and logging work.",
  rules: "Calls getLibraryStats once and reports the number of published sheets and the thinnest section.",
  summarize: () => "health check",
  tools: ["getLibraryStats"],
  maxSteps: 3,
  defaultSchedule: null,
  defaultMaxRunsPerDay: 20,
  docsSlug: "agents-overview",
  async run(_input, call) {
    const stats = await call<Stats>("getLibraryStats");
    const total = stats.sections.reduce((n, s) => n + s.published, 0);
    const thin = stats.sections.slice().sort((a, b) => a.published - b.published)[0];
    return `${total} published sheets; the thinnest section is ${thin?.name ?? "unknown"}. ${stats.pendingReview} waiting for review.`;
  },
};

type SkillCheck = { checked: number; failed: number; failures: { slug: string; problems: string[] }[] };

/** Rule-based quality check for printable skill sheets. Read-only: it never unpublishes. */
const qualityCheck: AgentDef = {
  key: "quality",
  name: "Quality check",
  description: "Checks published cutting and craft sheets: cut lines at least 2 mm thick, at least 15 mm from the page edge, and the scissor safety note on every page.",
  rules: "Calls checkSkillSheets and checkDrawings once each and lists everything that fails, with the problem. Never changes or unpublishes sheets: an admin decides.",
  summarize: () => "skill sheet safety check",
  tools: ["checkSkillSheets", "checkDrawings"],
  maxSteps: 3,
  defaultSchedule: "0 6 * * 1",
  defaultMaxRunsPerDay: 4,
  docsSlug: "quality-check-agent",
  async run(_input, call) {
    const r = await call<SkillCheck>("checkSkillSheets", { limit: 1000 });
    const dr = await call<SkillCheck & { reviewed: number }>("checkDrawings", {});
    const lines = [
      r.failed ? `${r.failed} of ${r.checked} skill sheets need attention:` : `All ${r.checked} skill sheets pass: cut lines thick enough, inside the safe margins, safety note present.`,
      ...r.failures.map((f) => `- ${f.slug}: ${f.problems.join("; ")}`),
      dr.failed ? `${dr.failed} of ${dr.checked} drawings need attention:` : `All ${dr.checked} drawings pass (${dr.reviewed} reviewed): every step adds lines, nothing cut off, lines thick enough, instructions match.`,
      ...dr.failures.map((f) => `- ${f.slug}: ${f.problems.join("; ")}`),
    ];
    return lines.join("\n");
  },
};

type Coverage = { byTheme: Record<string, number>; upcoming: { name: string; regions: string[] }[]; ideas: { name: string; theme: string; difficulty: "EASY" | "MEDIUM" | "HARD"; season?: string; why: string }[] };

/**
 * Content agent, first part: suggests new How to Draw subjects as DRAFT tasks for an admin,
 * from upcoming festivals/seasons and the thinnest theme. It never invents a drawing.
 */
const content: AgentDef = {
  key: "content",
  name: "Content",
  description: "Suggests new How to Draw subjects (festivals and seasons coming up, thin themes) as draft tasks: \"needs new SVG: giraffe, MEDIUM\".",
  rules: "Reads getDrawingCoverage. Up to 3 ideas for festivals/seasons in the next two months, then ideas for the theme with the fewest drawings, 5 tasks at most per run, never the same idea twice. Only creates draft tasks; a person draws, uploads and reviews the SVG.",
  summarize: () => "drawing ideas",
  tools: ["getDrawingCoverage", "createDrawingTask"],
  maxSteps: 8,
  defaultSchedule: "0 4 * * 1",
  defaultMaxRunsPerDay: 2,
  docsSlug: "content-agent",
  async run(_input, call) {
    const c = await call<Coverage>("getDrawingCoverage", {});
    const seasonal = c.ideas.filter((i) => i.season && c.upcoming.some((u) => u.name === i.season)).slice(0, 3);
    const thin = Object.entries(c.byTheme).sort((a, b) => a[1] - b[1])[0]?.[0];
    const rest = c.ideas.filter((i) => !i.season && i.theme === thin).slice(0, 5 - seasonal.length);
    const picks = [...seasonal, ...rest];
    for (const i of picks) await call("createDrawingTask", { name: i.name, difficulty: i.difficulty, theme: i.theme, why: i.season ? `${i.season} is coming up: ${i.why}` : `${i.theme} has the fewest drawings: ${i.why}` });
    if (!picks.length) return "No new drawing ideas right now (all ideas are made or already suggested).";
    return `Suggested ${picks.length} new drawings (draft tasks in Admin → Drawings): ${picks.map((p) => `${p.name} (${p.difficulty})`).join(", ")}. Coming up: ${c.upcoming.map((u) => u.name).join(", ") || "nothing"}.`;
  },
};

type Queued = { skipped: boolean; reason?: string; jobId?: string; total: number; perSection: Record<string, number>; exhausted?: string[] };

/** Every week: up to 50 new sheets in every section, into the review queue (never published by the agent). */
const sheetMaker: AgentDef = {
  key: "sheet-maker",
  name: "Weekly sheet maker",
  description: "Every Monday, queues up to 50 new sheets in every section. They wait in the review queue for an admin to approve.",
  rules: "Calls queueNewSheets once with 50 per section. Skips the week if a generation job is still running. Only new combinations (no duplicates); sections with nothing new left are listed. Never publishes.",
  summarize: () => "weekly new sheets",
  tools: ["queueNewSheets"],
  maxSteps: 2,
  defaultSchedule: "0 2 * * 1",
  defaultMaxRunsPerDay: 2,
  docsSlug: "sheet-maker-agent",
  async run(_input, call) {
    const r = await call<Queued>("queueNewSheets", { perSection: 50 });
    if (r.skipped) return `Skipped this week: ${r.reason}.`;
    const made = Object.entries(r.perSection).filter(([, n]) => n > 0);
    return [
      `Queued ${r.total} new sheets in ${made.length} sections (job ${r.jobId}). They are generated over the next minutes and wait in the review queue.`,
      ...made.map(([s, n]) => `- ${s}: ${n}`),
      r.exhausted?.length ? `Nothing new left in: ${r.exhausted.join(", ")} (add themes, words or drawings to make more).` : "",
    ]
      .filter(Boolean)
      .join("\n");
  },
};

export const AGENTS: AgentDef[] = [selfCheck, qualityCheck, content, sheetMaker];
export const agentDef = (key: string) => AGENTS.find((a) => a.key === key);
