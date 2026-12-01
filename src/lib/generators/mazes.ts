import "server-only";
import { contentWidth } from "@/lib/sheets/blocks";
import { drawArt } from "@/lib/art/draw";
import { loadArt } from "@/lib/art/library";
import { DIFFICULTY_LABEL, bottom, makeGenerate, page, range, rng, INK } from "./common";
import { startDot } from "./layout";
import type { Difficulty, Generator } from "./types";

const SIZE: Record<Difficulty, [number, number]> = { EASY: [5, 6], MEDIUM: [8, 10], HARD: [12, 15] };

/** Perfect maze (exactly one path) using a seeded recursive backtracker. Returns open passages. */
function buildMaze(cols: number, rows: number, rand: () => number) {
  const visited = new Set<number>();
  const open = new Set<string>(); // "a-b" with a < b
  const stack = [0];
  visited.add(0);
  while (stack.length) {
    const cur = stack[stack.length - 1]!;
    const cx = cur % cols,
      cy = Math.floor(cur / cols);
    const next = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ]
      .filter(([x, y]) => x! >= 0 && y! >= 0 && x! < cols && y! < rows && !visited.has(y! * cols + x!))
      .map(([x, y]) => y! * cols + x!);
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rand() * next.length)]!;
    visited.add(n);
    open.add(cur < n ? `${cur}-${n}` : `${n}-${cur}`);
    stack.push(n);
  }
  return open;
}

/** Start/goal picture pairs that make a little story. */
function pairs() {
  const art = loadArt().filter((a) => a.vector);
  const by = (t: string) => art.filter((a) => a.theme === t);
  const animals = by("animals"),
    food = [...by("fruits"), ...by("vegetables")],
    homes = [...by("home"), ...by("nature")];
  const out: [string, string][] = [];
  animals.forEach((a, i) => {
    out.push([a.id, food[i % food.length]!.id]);
    out.push([a.id, homes[(i * 3) % homes.length]!.id]);
  });
  by("vehicles").forEach((v, i) => out.push([v.id, homes[(i * 5 + 1) % homes.length]!.id]));
  return out;
}

export const generator: Generator = {
  section: "mazes",
  name: "Mazes",
  description:
    "Help a friend through the maze. Easy, medium and challenge mazes made by an algorithm, so every one is different.",
  category: "puzzles",
  subject: "art-motor",
  target: 150,
  combos: () =>
    (["EASY", "MEDIUM", "HARD"] as Difficulty[]).flatMap((difficulty) =>
      range(1, 300).map((seed) => ({
        ageGroup: difficulty === "HARD" ? ("5-6" as const) : ("4-5" as const),
        theme: "mixed",
        difficulty,
        variant: String(seed),
      })),
    ),
  spec: ({ difficulty, variant }) => {
    const seed = Number(variant);
    const list = pairs();
    const [fromId, toId] =
      list[(seed * 7 + (difficulty === "EASY" ? 0 : difficulty === "MEDIUM" ? 3 : 5)) % list.length]!;
    const art = loadArt();
    const from = art.find((a) => a.id === fromId)!;
    const to = art.find((a) => a.id === toId)!;
    const title = `Help the ${from.word} find the ${to.word}`;
    return {
      title: `${title} (${DIFFICULTY_LABEL[difficulty]} maze ${seed})`,
      slug: `maze-${difficulty.toLowerCase()}-${seed}-${from.name}-to-${to.name}`,
      description: `A ${DIFFICULTY_LABEL[difficulty]} maze: draw a line from the ${from.word} to the ${to.word} without crossing any walls.`,
      tags: ["maze", difficulty.toLowerCase(), from.theme],
      skills: ["problem-solving", "pencil-control"],
      grades: difficulty === "EASY" ? ["4-5"] : difficulty === "MEDIUM" ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(paper, title, "Draw a line through the maze. Don’t cross the walls!", (doc, top) => {
          const [cols, rows] = SIZE[difficulty];
          const pic = 70;
          const areaTop = top + pic - 8;
          const areaH = bottom(doc) - areaTop - pic + 8;
          const cell = Math.min(contentWidth(doc) / cols, areaH / rows);
          const w = cell * cols,
            h = cell * rows;
          const x0 = (doc.width - w) / 2,
            y0 = areaTop + (areaH - h) / 2;
          const open = buildMaze(cols, rows, rng(`maze${difficulty}${seed}`));
          const isOpen = (a: number, b: number) => open.has(a < b ? `${a}-${b}` : `${b}-${a}`);
          let d = "";
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const i = y * cols + x;
              const px = x0 + x * cell,
                py = y0 + y * cell;
              // top wall (entrance gap above the first cell)
              if (y === 0 ? x !== 0 : !isOpen(i, i - cols)) d += `M${px} ${py} L${px + cell} ${py} `;
              if (x === 0 || !isOpen(i, i - 1)) d += `M${px} ${py} L${px} ${py + cell} `;
              if (x === cols - 1) d += `M${px + cell} ${py} L${px + cell} ${py + cell} `;
              // bottom wall (exit gap under the last cell)
              if (y === rows - 1 && x !== cols - 1) d += `M${px} ${py + cell} L${px + cell} ${py + cell} `;
            }
          }
          const wall = difficulty === "HARD" ? 2.6 : difficulty === "MEDIUM" ? 3.4 : 4.2;
          doc.items.push({ type: "path", d, x: 0, y: 0, scale: 1, stroke: INK.text, width: wall });
          drawArt(doc, from, x0 + cell / 2 - pic / 2 - (cell < pic ? 0 : 0), y0 - pic - 2, pic);
          drawArt(doc, to, x0 + w - cell / 2 - pic / 2, y0 + h + 2, pic);
          startDot(doc, x0 + cell / 2, y0 + 2, 4.5);
        }),
    };
  },
};
export const generate = makeGenerate(generator);
