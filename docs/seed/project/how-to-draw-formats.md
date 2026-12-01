---
title: How to Draw formats
order: 20
parent: how-to-draw
---
`buildDrawingPage(drawing, format, paper)` in `src/lib/generators/how-to-draw.ts`. A4 and US Letter, 12 mm safe margins, title at the top, Name and Date line, small TraceTots mark, at most 8 panels per page.

| Format | Page | Ages (from difficulty) |
|---|---|---|
| `steps` | Numbered panels in a 2-column grid (4, 6 or 8). Earlier steps light grey, the new lines thick black, a short instruction under each; the last panel is the finished drawing. Odd step counts get a "Your turn! Draw it here." panel. | all |
| `steps-practice` | The steps in a strip at the top, a big empty box to draw it yourself. | 4–5, 5–6 |
| `trace-draw` | The finished drawing dotted to trace, then an empty box to draw it alone. | all |
| `grid` | The drawing on a 4×4 grid (A–D, 1–4), an empty grid to copy square by square. | 5–6 |
| `symmetry` | Left half drawn, right half hidden with a light grid and a red mirror line. Symmetric drawings only. | 5–6 |
| `colour` | The finished drawing big and clear, a small colour reference in the corner (from `data-color`). | all |

Age mapping: EASY drawings → 3–4 and 4–5; MEDIUM → 4–5 and 5–6; HARD → 5–6. A format is made only for the ages above, so 3–4 gets steps, trace and draw, colour it.

US Letter titles use the US title (Ladybug) and American spelling (Color the…).

```bash
npm run generate:bulk -- --how-to-draw
npm run sheets:rebuild -- --section=how-to-draw
```
