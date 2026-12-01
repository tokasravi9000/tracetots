/**
 * Writes public/art/how-to-draw/<theme>/<name>.svg (step layers <g id="step-N">,
 * optional <g id="color-reference">) and public/art/how-to-draw/manifest.json from
 * scripts/how-to-draw/drawings.ts.   npm run drawings:make
 * New drawings start unreviewed: review them in Admin → Drawings before sheets publish.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { DRAWINGS, type Part } from "./drawings";

const ROOT = path.join(process.cwd(), "public/art/how-to-draw");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const part = (p: Part) => (typeof p === "string" ? { d: p } : p);
export const difficultyFor = (steps: number) => (steps <= 4 ? "EASY" : steps <= 6 ? "MEDIUM" : "HARD");
export const agesFor = (d: string) => (d === "EASY" ? ["3-4", "4-5"] : d === "MEDIUM" ? ["4-5", "5-6"] : ["5-6"]);

const old = existsSync(path.join(ROOT, "manifest.json")) ? (JSON.parse(readFileSync(path.join(ROOT, "manifest.json"), "utf8")).items as { name: string; added?: string }[]) : [];
const items = DRAWINGS.map((d) => {
  const dir = path.join(ROOT, d.theme);
  mkdirSync(dir, { recursive: true });
  const groups = d.steps
    .map((s, i) => {
      const color = d.colors?.[i];
      const paths = s.parts
        .map(part)
        .map((p) => (p.dot ? `    <path d="${p.d}" fill="#1D2939" stroke="none"/>` : `    <path d="${p.d}"${color ? ` data-color="${color}"` : ""}/>`))
        .join("\n");
      return `  <g id="step-${i + 1}">\n${paths}\n  </g>`;
    })
    .join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none" stroke="#1D2939" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">\n  <title>How to draw a ${esc(d.title["en-GB"].toLowerCase())}</title>\n${groups}\n</svg>\n`;
  writeFileSync(path.join(dir, `${d.name}.svg`), svg);
  const difficulty = difficultyFor(d.steps.length);
  return {
    name: d.name,
    file: `${d.theme}/${d.name}.svg`,
    title: { "en-GB": d.title["en-GB"], "en-US": d.title["en-US"] ?? d.title["en-GB"], hi: d.title.hi },
    theme: d.theme,
    difficulty,
    ageGroups: agesFor(difficulty),
    shapes: d.shapes,
    symmetric: Boolean(d.symmetric),
    steps: d.steps.map((s) => s.say),
    license: "CC0-1.0",
    source: "Original drawing made for TraceTots from simple shapes (scripts/how-to-draw/drawings.ts)",
    reviewed: false,
    added: old.find((o) => o.name === d.name)?.added ?? new Date().toISOString().slice(0, 10),
  };
});
writeFileSync(
  path.join(ROOT, "manifest.json"),
  JSON.stringify({ _readme: "One entry per step drawing. Every drawing must be reviewed in Admin → Drawings before its sheets publish. Licence and source are required.", items }, null, 2) + "\n",
);
console.log(`Wrote ${items.length} drawings to public/art/how-to-draw`);
