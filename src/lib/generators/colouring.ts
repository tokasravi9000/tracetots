import "server-only";
import { MARGIN, contentWidth, practiceRow } from "@/lib/sheets/blocks";
import { artTransform, drawArt } from "@/lib/art/draw";
import { aWord, loadArt, theWord, type Art } from "@/lib/art/library";
import { flattenPath, labelPoint, type Pt } from "@/lib/sheets/geometry";
import { bottom, makeGenerate, page, INK } from "./common";
import { text } from "./layout";
import type { Generator } from "./types";

// ───────── Colouring pages ─────────

export const colouringGenerator: Generator = {
  section: "colouring-pages",
  name: "Colouring pages",
  description: "One big picture with thick lines that are easy to colour inside.",
  category: "drawing",
  subject: "art-motor",
  target: 150,
  combos: () =>
    (["plain", "word"] as const).flatMap((v) =>
      loadArt({ seasonal: true })
        .filter((a) => v === "plain" || /^[a-z ]+$/i.test(a.word))
        .map((a) => ({
          ageGroup: v === "plain" ? ("3-4" as const) : ("4-5" as const),
          theme: a.theme,
          difficulty: "EASY" as const,
          variant: `${a.id}:${v}`,
        })),
    ),
  spec: ({ variant }) => {
    const [artId, v] = variant.split(":") as [string, "plain" | "word"];
    const art = loadArt({ seasonal: true }).find((a) => a.id === artId)!;
    const title = `Colour ${theWord(art)}`;
    return {
      title: v === "word" ? `Colour ${theWord(art)} and trace the word` : title,
      slug: `colouring-${art.name}${v === "word" ? "-with-word" : ""}`,
      description:
        v === "word"
          ? `A big ${art.proper ? "picture of " : ""}${art.word} to colour, plus the word “${art.word}” to trace.`
          : `A big ${art.proper ? "picture of " : ""}${art.word} with thick, clear lines. Perfect first colouring.`,
      tags: ["colouring-page", art.theme, art.name],
      skills: v === "word" ? ["colours", "letter-formation"] : ["colours", "pencil-control"],
      grades: v === "plain" ? ["3-4", "4-5"] : ["4-5", "5-6"],
      build: (paper) =>
        page(
          paper,
          v === "word" ? `Colour ${theWord(art)}` : title,
          v === "word" ? "Colour the picture. Then trace the word." : `Colour ${theWord(art)}. Stay inside the lines!`,
          (doc, top) => {
            const wordSpace = v === "word" ? 120 : 10;
            const size = Math.min(contentWidth(doc), bottom(doc) - top - wordSpace);
            drawArt(doc, art, MARGIN + (contentWidth(doc) - size) / 2, top + 4, size, { width: 4 });
            if (v === "word") {
              text(doc, `This is ${aWord(art)}.`, MARGIN, bottom(doc) - 92, 14, {
                color: INK.muted,
              });
              practiceRow(doc, art.word, bottom(doc) - 76, 54, { copies: 2 });
            }
          },
        ),
    };
  },
};
export const generateColouring = makeGenerate(colouringGenerator);

// ───────── Colour by number ─────────

export const COLOUR_HEX: Record<string, string> = {
  red: "#E53935",
  orange: "#FB8C00",
  yellow: "#FDD835",
  green: "#43A047",
  blue: "#1E88E5",
  purple: "#8E24AA",
  pink: "#EC407A",
  brown: "#8D6E63",
  grey: "#9E9E9E",
  black: "#212121",
};

type Label = { partIndex: number; point: Pt; number: number };

/** Number positions for each coloured region, or null when a region is too small to label clearly. */
export function colourByNumberPlan(art: Art): { colours: string[]; labels: Label[] } | null {
  if (!art.vector || art.colors.length < 2) return null;
  const colours = art.colors.filter((c) => COLOUR_HEX[c]);
  if (colours.length < 2) return null;
  const polys = art.parts.map((p) => (p.kind === "region" ? (flattenPath(p.d, 10)[0]?.points ?? null) : null));
  const [, , vw] = art.viewBox;
  const labels: Label[] = [];
  for (const [i, part] of art.parts.entries()) {
    if (part.kind !== "region" || !part.color || part.color === "white" || !COLOUR_HEX[part.color]) continue;
    const poly = polys[i];
    if (!poly) return null;
    const covers = polys.slice(i + 1).filter((p): p is Pt[] => Boolean(p));
    const spot = labelPoint(poly, covers, 28);
    if (!spot || spot.room < vw * 0.035) return null; // too small for a readable number
    labels.push({ partIndex: i, point: spot.point, number: colours.indexOf(part.color) + 1 });
  }
  return labels.length >= 2 ? { colours, labels } : null;
}

export const colourByNumberGenerator: Generator = {
  section: "colour-by-number",
  name: "Colour by number",
  description: "Colour each part using the number key. Practise numbers and colour names.",
  category: "drawing",
  subject: "numeracy",
  target: 50,
  combos: () =>
    loadArt({ seasonal: true })
      .filter((a) => colourByNumberPlan(a))
      .flatMap((a) =>
        (["numbers", "big"] as const).map((v) => ({
          ageGroup: "5-6" as const,
          theme: a.theme,
          difficulty: v === "big" ? ("EASY" as const) : ("MEDIUM" as const),
          variant: `${a.id}:${v}`,
        })),
      ),
  spec: ({ variant }) => {
    const [artId, v] = variant.split(":") as [string, "numbers" | "big"];
    const art = loadArt({ seasonal: true }).find((a) => a.id === artId)!;
    const plan = colourByNumberPlan(art)!;
    const title = `Colour by number: ${art.word}`;
    return {
      title: v === "big" ? `${title} (big numbers)` : title,
      slug: `colour-by-number-${art.name}${v === "big" ? "-big" : ""}`,
      description: `Colour ${theWord(art)} using the key: ${plan.colours.map((c, i) => `${i + 1} = ${c}`).join(", ")}.`,
      tags: ["colour-by-number", art.theme, art.name],
      skills: ["colours", "number-recognition"],
      grades: v === "big" ? ["4-5", "5-6"] : ["5-6"],
      build: (paper) =>
        page(paper, title, "Find each number in the key and colour that part.", (doc, top) => {
          const keyH = 70;
          const size = Math.min(contentWidth(doc), bottom(doc) - top - keyH - 10);
          const x = MARGIN + (contentWidth(doc) - size) / 2;
          drawArt(doc, art, x, top + 4, size, { width: 3.4 });
          const { scale, ox, oy } = artTransform(art, x, top + 4, size);
          const fs = v === "big" ? 26 : 18;
          for (const l of plan.labels)
            text(doc, String(l.number), ox + l.point[0] * scale, oy + l.point[1] * scale + fs * 0.36, fs, {
              bold: true,
              align: "center",
            });
          // Key
          const ky = bottom(doc) - keyH + 10;
          doc.items.push({
            type: "rect",
            x: MARGIN,
            y: ky,
            w: contentWidth(doc),
            h: keyH - 14,
            radius: 10,
            stroke: INK.ruling,
            width: 1,
          });
          const slot = contentWidth(doc) / plan.colours.length;
          plan.colours.forEach((c, i) => {
            const cx = MARGIN + slot * i + 18;
            doc.items.push({
              type: "circle",
              cx: cx + 10,
              cy: ky + (keyH - 14) / 2,
              r: 11,
              fill: COLOUR_HEX[c],
              stroke: INK.text,
              width: 1,
            });
            text(doc, `${i + 1} = ${c}`, cx + 28, ky + (keyH - 14) / 2 + 6, 15, { bold: true });
          });
        }),
    };
  },
};
export const generateColourByNumber = makeGenerate(colourByNumberGenerator);
