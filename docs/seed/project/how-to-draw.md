---
title: How to Draw
order: 17
---
Step-by-step drawing pages: children draw simple pictures from shapes they know. Section `how-to-draw` (category Drawing & colouring), generator `src/lib/generators/how-to-draw.ts`, data `src/lib/drawings/`, pages `/how-to-draw` and `/how-to-draw/<slug>`, admin `/admin/drawings`.

- 40 original drawings (16 animals, 7 nature, 8 things, 9 seasonal), CC0, drawn for TraceTots from simple shapes: see [[step-drawing-svg-format]].
- Six formats per drawing (~182 sheets): see [[how-to-draw-formats]].
- **Every drawing must be reviewed in Admin → Drawings before its sheets publish** ([[drawing-editor]]). Unreviewed drawings' sheets stay in the review queue, and workbooks refuse to include them.
- Workbooks: [[how-to-draw-workbooks]].

## Website

- `/how-to-draw`: filters by theme, level (Easy 3–4 steps, Medium 5–6, Harder 7–8) and age (local class names), big thumbnails of the finished drawings, drawing workbooks.
- `/how-to-draw/<slug>`: the finished drawing, **"Show me the steps"** player (each new part draws in; Next / Back; with reduced motion the steps just appear), the steps as a list, the formats as tabs with previews and downloads, and **Download all formats** (Premium, `/api/how-to-draw/<slug>/all`).
- SEO titles: "How to Draw a Bird for Kids – Easy Step by Step Printable"; visitors in India also see the Hindi title ("चिड़िया कैसे बनाएं"), which is in the description too.
- Home page: "How to Draw" row. Sitemap: hub + every public drawing.

## Agents and Insights

- **Content agent** (`content`): suggests new subjects from upcoming festivals/seasons and the thinnest theme (`src/config/drawing-ideas.ts`) as DRAFT tasks ("Needs new SVG: giraffe, MEDIUM") shown in Admin → Drawings. It never creates a drawing.
- **Quality check** (`quality`): `checkDrawings` re-checks every drawing and its steps sheet (A4 + Letter).
- **Parent planner**: planned; will add "drawing practice" days from reviewed drawings.
- **Insights**: tracked keywords in `src/config/insights-keywords.ts` (e.g. "how to draw a bird for kids", "easy drawing for kids step by step", "drawing worksheets for kindergarten").

## Logo note

How to Draw sheets carry a small TraceTots mark top right because the brief asked for it (other single sheets stay unbranded). Turn it off with `HOW_TO_DRAW_LOGO = false` in the generator and run `npm run sheets:rebuild -- --section=how-to-draw`.
