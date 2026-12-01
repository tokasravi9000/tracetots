import "server-only";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/** Auto-generated, always-current doc blocks (read straight from the code). */

const ROOT = process.cwd();

// ───────── Pages & routes ─────────

/** First match wins. Mirrors proxy.ts, the data access layer and each route's own checks. */
const ACCESS: [RegExp, string][] = [
  [/^\/api\/cron\//, "cron (Bearer CRON_SECRET)"],
  [/^\/api\/webhooks\//, "provider signature (Stripe / Razorpay)"],
  [/^\/api\/admin\//, "admin"],
  [/^\/admin/, "admin"],
  [/^\/school\/(dashboard|planner)/, "school"],
  [/^\/api\/school\//, "school"],
  [/^\/api\/packs\//, "logged-in + pack owner or premium"],
  [/^\/api\/worksheets\/\[id\]\/download/, "logged-in (premium sheets: premium or pack)"],
  [/^\/api\/(make|billing|planner|helpdesk)/, "logged-in (limits per plan)"],
  [/^\/(account|checkout|welcome|planner)/, "logged-in"],
  [/^\/api\/auth\//, "public (Auth.js)"],
  [/^\/api\/files\//, "signed URL"],
  [/^\/api\/previews\//, "public (drafts: admin)"],
];

function walk(dir: string, out: string[] = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/^(page|route)\.tsx?$/.test(entry) || /^(sitemap|robots|opengraph-image)\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

export function routesMarkdown() {
  const appDir = path.join(ROOT, "src/app");
  const rows = walk(appDir)
    .map((file) => {
      const rel = path.relative(appDir, file).split(path.sep);
      const name = rel.pop()!;
      const segments = rel.filter((s) => !/^\(.*\)$/.test(s));
      let url = "/" + segments.join("/");
      if (/^(sitemap|robots)\./.test(name)) url = `/${name.split(".")[0]}.${name.startsWith("sitemap") ? "xml" : "txt"}`;
      if (name.startsWith("opengraph-image")) url = `${url === "/" ? "" : url}/opengraph-image`;
      const kind = name.startsWith("route") ? "API" : name.startsWith("page") ? "Page" : "Metadata";
      const access = ACCESS.find(([re]) => re.test(url))?.[1] ?? "public";
      return { url: url.replace(/\/$/, "") || "/", kind, access, file: path.relative(ROOT, file) };
    })
    .sort((a, b) => a.url.localeCompare(b.url));
  return [
    `${rows.length} routes found in \`src/app\`. Access levels follow proxy.ts, the data access layer (\`requireUser\` / \`requireAdmin\`) and each route's own checks. Premium/school limits inside public pages (e.g. premium sheet downloads) are enforced by \`getEntitlements()\`.`,
    "",
    "| URL | Type | Access | File |",
    "|---|---|---|---|",
    ...rows.map((r) => `| \`${r.url}\` | ${r.kind} | ${r.access} | \`${r.file}\` |`),
  ].join("\n");
}

// ───────── Database ─────────

export function databaseMarkdown() {
  const schema = readFileSync(path.join(ROOT, "prisma/schema.prisma"), "utf8");
  const out: string[] = [];
  const enums = [...schema.matchAll(/enum (\w+) \{([^}]*)\}/g)].map((m) => `- **${m[1]}**: ${m[2]!.split("\n").map((l) => l.replace(/\/\/.*/, "").trim()).filter(Boolean).join(", ")}`);
  const models = [...schema.matchAll(/((?:\/\/\/[^\n]*\n)*)model (\w+) \{([^}]*)\}/g)];
  out.push(`${models.length} models and ${enums.length} enums in \`prisma/schema.prisma\`.`, "");
  for (const [, docs, name, body] of models) {
    out.push(`### ${name}`);
    const note = docs!.split("\n").map((l) => l.replace(/^\/\/\/\s?/, "").trim()).filter(Boolean).join(" ");
    if (note) out.push("", note);
    out.push("", "| Field | Type | Notes |", "|---|---|---|");
    let pendingDoc = "";
    for (const line of body!.split("\n")) {
      const t = line.trim();
      if (t.startsWith("///")) {
        pendingDoc += t.replace(/^\/\/\/\s?/, "") + " ";
        continue;
      }
      const m = /^(\w+)\s+([\w\[\]?]+)(.*)$/.exec(t);
      if (!m || t.startsWith("@@")) continue;
      const attrs = m[3]!.replace(/\/\/.*$/, "").trim();
      const inline = /\/\/\s*(.*)$/.exec(m[3]!)?.[1] ?? "";
      out.push(`| ${m[1]} | \`${m[2]}\` | ${[attrs.replace(/\|/g, "\\|"), pendingDoc.trim(), inline].filter(Boolean).join(" · ")} |`);
      pendingDoc = "";
    }
    out.push("");
  }
  out.push("### Enums", "", ...enums);
  return out.join("\n");
}

// ───────── Environment ─────────

/** Names + descriptions from .env.example. Values are never shown. */
export function envMarkdown() {
  const lines = readFileSync(path.join(ROOT, ".env.example"), "utf8").split("\n");
  const rows: string[] = ["| Variable | Description |", "|---|---|"];
  let comments: string[] = [];
  let section = "";
  for (const raw of lines) {
    const l = raw.trim();
    const sec = /^#\s*──\s*(.+?)\s*──/.exec(l);
    if (sec) {
      section = sec[1]!;
      comments = [];
      continue;
    }
    if (l.startsWith("#")) {
      const c = l.replace(/^#\s?/, "").trim();
      if (c && !/^─+$/.test(c)) comments.push(c);
      continue;
    }
    const v = /^([A-Z0-9_]+)=/.exec(l);
    if (v) {
      rows.push(`| \`${v[1]}\` | ${[section ? `*${section}*` : "", comments.join(" ")].filter(Boolean).join(" · ").replace(/\|/g, "\\|")} |`);
      comments = [];
    }
    if (!l) comments = [];
  }
  return [`Read from \`.env.example\`. Values are never shown here.`, "", ...rows].join("\n");
}

// ───────── Agent tools ─────────

export async function agentToolsMarkdown() {
  try {
    const { listAllTools } = await import("@/lib/agents/registry");
    const tools = listAllTools();
    if (!tools.length) return "No agent tools are registered yet.";
    return [
      `${tools.length} tools registered in \`src/lib/agents\`. Agents can never run PUBLISH tools; publishing is always done by a person.`,
      "",
      "| Tool | Permission | Used by | Description |",
      "|---|---|---|---|",
      ...tools.map((t) => `| \`${t.name}\` | ${t.permission} | ${t.agents.join(", ")} | ${t.description.replace(/\|/g, "\\|")} |`),
    ].join("\n");
  } catch {
    return "No agent tools are registered yet.";
  }
}

export async function autoMarkdown(key: string | null) {
  if (key === "routes") return routesMarkdown();
  if (key === "database") return databaseMarkdown();
  if (key === "env") return envMarkdown();
  if (key === "agent-tools") return agentToolsMarkdown();
  return null;
}
