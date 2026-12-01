---
title: Skill sections
order: 15
---
Ten fine-motor and life-skills sections (category **Fine motor skills**, slug `skills`), ~410 sheets. Code: `src/lib/generators/skills/`. Pages: `/skills/fine-motor` (hub) and `/skills/<section>` (canonical; `/worksheets/skills/<section>` points there).

| # | Section | Ages | What |
|---|---|---|---|
| 25 | `scissor-cutting` | 3–6 | Levels A fringe, B straight, C zigzag, D wavy, E spirals, F shapes, G pictures |
| 26 | `cut-and-paste` | 4–6 | Sort by group, size, colour; match shadows; stories in order |
| 27 | `colour-within-lines` | 3–6 | Thick borders that get thinner level by level |
| 28 | `dot-marker` | 3–4 | Do-a-dot letters, numbers 1–10, shapes, animals |
| 29 | `playdough-mats` | 3–4 | Letters, numbers 1–10 + balls to roll, shapes, "make 5 balls" |
| 30 | `lacing-cards` | 4–6 | Cut-out cards with hole markers (adult punches) |
| 31 | `paper-folding` | 5–6 | Fan, cup, house: step pictures + paper to cut and fold |
| 32 | `cut-apart-puzzles` | 4–6 | 4 and 6 pieces (4–5), 9 pieces (5–6), in colour |
| 33 | `sequencing` | 4–6 | First-next-last, number the steps, draw the last, picture patterns |
| 34 | `emotions-life-skills` | 3–6 | Name the feeling, feelings faces, teeth, hands, dressing, tidying |

Age path (from the plan): 3–4 cutting A–C, colour within the lines, dot marker, playdough · 4–5 cutting A–F, cut and paste, puzzles 4–6, lacing · 5–6 cutting D–G, cut-and-paste sequencing, puzzles 9, folding, life skills.

## Cutting rules (enforced)

Every sheet with cut lines (cutting, cut and paste, lacing, puzzles, folding paper):

- thick dashed cut lines, at least **2 mm** (`CUT_WIDTH` 2.1 mm), with a small scissor icon at each start point;
- cutting areas at least **15 mm** from the page edge; all sheets keep 12 mm safe margins on A4 and US Letter;
- one activity per strip so a page can be cut apart;
- footer on every sheet: **"Use child-safe scissors with an adult watching. Print one-sided."**

`checkCuttingSheet()` (`kit.ts`) checks this and is the section's `check` hook: `runGenerator` refuses to save a sheet with problems, `npm test` checks every combination on both paper sizes, and the [[quality-check-agent]] re-checks published sheets.

## Pictures

Library art (`public/art`, licences in its manifest) plus original line pictures drawn for TraceTots in `skills/pictures.ts` (feelings faces, story steps, routines; CC0, thick simple lines). No copyrighted characters.

## How to generate

```bash
npm run generate:bulk -- --skills          # all 10 sections
npm run sheets:rebuild -- --section=dot-marker
```
Admin → Generate has an "All skill sections (fine motor)" chip.
