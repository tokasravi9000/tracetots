---
title: Picture library & licences
order: 6
---
## Where pictures live

- Every SVG in `public/art/<theme>/` is picked up automatically by `src/lib/art/library.ts`.
- Themes: animals, fruits, vegetables, vehicles, nature, home, school, festivals, christmas.
- Licence and source for each file are in `public/art/manifest.json`.
- `"proper": true` in the manifest marks a name, not a thing (Santa): titles then say "Colour Santa", not "Colour the Santa".

## Seasonal themes (Christmas…)

`SEASONAL_THEMES` in `src/lib/art/library.ts` (now `christmas`). Their pictures are **left out of `loadArt()`** unless a generator asks with `loadArt({ seasonal: true })`. Without this, adding the Christmas pictures would have changed 130 existing sheets on the next rebuild (e.g. a gingerbread man in the corner of "Trace the letter G", letter matching sets) and replaced 9 "letter and picture" sheets ("C is for cake" → "C is for candy cane").

- Use seasonal pictures: colouring pages, colour by number, dot-to-dot (all pictures), and counting, picture sums and number matching (their theme sets, via `themeArt()` and `COUNTING_THEMES_WITH_SEASONAL`), plus festival sections such as `christmas-tracing`.
- Never: letter sheets and "letter and picture", letter matching, mazes, pre-writing, Hindi sheets, skills, workbooks.
- `themeNoun()` gives the theme's words for titles ("Count and circle: Christmas pictures 1–10").
- `src/lib/generators/christmas.test.ts` checks that no everyday picker sees a Christmas picture. See [[festivals]].

## Adding pictures

1. Drop the SVG into the right theme folder (simple shapes and clear outlines; nothing scary).
2. Run `npm run art:check`. It adds stub entries for new files.
3. Fill in `license` and `source` for each new entry. The check warns until every picture has them.

## Licences

TODO: confirm the licence of every picture in `manifest.json` before launch. Only use pictures that are public domain, CC0, or that we drew ourselves (`scripts/starter-art.py` made the starter set).
