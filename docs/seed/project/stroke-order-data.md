---
title: Stroke-order data
order: 2
parent: hindi
---
## Format

`/data/hindi/strokes.json` (default) or the `hindi/strokes` row in ContentList (admin edits):

```json
{ "letters": { "क": { "start": [0.3, 0.35], "strokes": [[[0.3, 0.35], [0.35, 0.5], [0.3, 0.7]]] } } }
```

Points are fractions (0–1) of the letter's ink box in the tracing font (x right, y down). `start` = the green start dot; each stroke is a polyline in writing order with an arrowhead at its end.

## Rules

- **Never guess.** A letter without data shows no dot and no arrows; `/admin/hindi/test` and `/admin/hindi/strokes` list it as "stroke order TODO".
- Data should be confirmed by a teacher.

## Editing

`/admin/hindi/strokes?letter=क`: click to place the start dot, click points along each stroke, "Finish stroke", "Save stroke order". "Mark unknown" removes the data. Then rebuild the tracing sheets: `npm run sheets:rebuild -- --section=hindi-swar` and `--section=hindi-vyanjan`.

## Status

No letter has stroke data yet (all 50 are TODO).
