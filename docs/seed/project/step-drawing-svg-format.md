---
title: Step drawing SVG format
order: 18
parent: how-to-draw
---
One SVG per drawing in `public/art/how-to-draw/<theme>/<name>.svg` (themes: animals, nature, things, seasonal) plus an entry in `public/art/how-to-draw/manifest.json`.

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none"
     stroke="#1D2939" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
  <g id="step-1"><path d="…" data-color="blue"/></g>
  <g id="step-2"><path d="…"/></g>
  <g id="step-3"><path d="…"/><path d="…" fill="#1D2939" stroke="none"/></g>
  <g id="details">…</g>          <!-- optional: extra lines drawn with the last step -->
  <g id="color-reference">…</g>  <!-- optional -->
</svg>
```

- **3 to 8 step layers** `<g id="step-N">`. Each step adds only 1–2 new parts. Difficulty: EASY 3–4 steps, MEDIUM 5–6, HARD 7–8.
- Shapes: path, circle, ellipse, rect, line, polyline, polygon. **No transforms, text, images or nested groups** (flatten in Inkscape: Path → Object to Path, save as Plain SVG).
- Solid dots (eyes, spots): `fill="#1D2939" stroke="none"`. `data-color="red"` on a closed shape feeds the small colour reference.
- Style: built from shapes a child knows (circle, oval, square, triangle, curve, line); thick smooth black lines (stroke-width ≥ 2% of the viewBox); no shading or tiny details; friendly, original designs only. **No copyrighted or famous characters, mascots or brands.**

Manifest entry: `name`, `file`, `title` (`en-GB`, `en-US`, `hi`), `theme`, `difficulty`, `ageGroups`, `shapes`, `symmetric`, `steps` (one short instruction per step), `license`, `source`, `reviewed`.

## Authoring

The first 40 are written as code in `scripts/how-to-draw/drawings.ts` (shape helpers); `npm run drawings:make` writes the SVGs and manifest, `npm run drawings:seed [-- --refresh]` imports them into the `Drawing` table (only unreviewed rows are refreshed). New drawings can also be uploaded in [[drawing-editor]].

## Checks (`src/lib/drawings/checks.ts`)

Every step adds new lines; nothing goes outside the drawing area; lines are thick enough; one instruction per step, under 14 words, and the first names a simple shape. Used by the editor, the review button, `npm test` and the quality agent.
