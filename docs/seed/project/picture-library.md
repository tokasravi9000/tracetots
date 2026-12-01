---
title: Picture library & licences
order: 6
---
## Where pictures live

- Every SVG in `public/art/<theme>/` is picked up automatically by `src/lib/art/library.ts`.
- Themes: animals, fruits, vegetables, vehicles, nature, home, school, festivals.
- Licence and source for each file are in `public/art/manifest.json`.

## Adding pictures

1. Drop the SVG into the right theme folder (simple shapes and clear outlines; nothing scary).
2. Run `npm run art:check`. It adds stub entries for new files.
3. Fill in `license` and `source` for each new entry. The check warns until every picture has them.

## Licences

TODO: confirm the licence of every picture in `manifest.json` before launch. Only use pictures that are public domain, CC0, or that we drew ourselves (`scripts/starter-art.py` made the starter set).
