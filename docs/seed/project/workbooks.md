---
title: Workbooks
order: 16
---
Multi-page PDFs built from generator pages. Definitions: `src/lib/workbooks/definitions.ts`; builder: `build.ts`; saving: `save.ts`; page: `/workbooks`.

| Workbook | Pages | Ages | Region |
|---|---|---|---|
| Scissor Cutting Skills (levels A→G) | 30 | 3–6 | all |
| Cut and Paste | 24 | 4–6 | all |
| Fine Motor Skills Starter (cutting, colouring, dot marker, playdough) | 30 | 3–5 | all |
| Pre-Writing + Cutting | 20 | 3–5 | all |
| Hindi + Fine Motor | 24 | 3–5 | India only |

Every workbook: **cover** (small TraceTots logo, title, a blank line "This book belongs to" for the child's name, age range, levels, safety note), **parent guide** (how to help, safety, 5–10 minutes a day, book tips), **contents**, the activity pages (numbered), **"I did it!" tracker** (a star per page to colour) and a **certificate**. The child's name is only ever written by hand: nothing is stored.

> The cover is the only place with the TraceTots logo; single sheets stay unbranded (see the 2026-11-18 changelog entry).

## How it is sold

Each workbook is saved as one premium `Worksheet` (section `workbooks`, multi-page, A4 + US Letter, first 3 pages as previews in `worksheets/<id>/page-<n>.png`) inside a `Pack` with price tier `workbook`. So buying, Premium access ("Included in Premium") and downloads reuse the pack flow. Prices come from [[regions-pricing]].

## Build / rebuild

```bash
npm run workbooks:build                    # all
npm run workbooks:build -- --only=scissor-skills-workbook
```
Re-running replaces the files in place. Rebuild after changing a generator the workbook uses.
