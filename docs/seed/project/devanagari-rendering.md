---
title: Devanagari rendering
order: 1
parent: hindi
---
## Why

pdf-lib / fontkit can't do Indic shaping: matras (ि ी …) end up in the wrong place and half letters and conjuncts (क्ष त्र ज्ञ श्र) fall apart.

## How

- **HarfBuzz** (`harfbuzzjs`, WebAssembly) shapes the text; the glyph outlines become ordinary SVG paths in page coordinates (`src/lib/sheets/devanagari.ts`). PDFs and previews draw those paths, so they look identical and no font is embedded.
- Chosen over headless Chromium because it is free, small, runs in Vercel functions (no 150 MB browser), gives us the exact outline needed for dotted tracing letters, and keeps the generator interface unchanged.
- Any `text` item containing Devanagari is shaped automatically by `outlineText` (`src/lib/sheets/text.ts`). Call `await ensureShaper()` first (`runGenerator`, `renderPdf` and the name maker routes do).
- `harfbuzzjs` is in `serverExternalPackages` (its `.wasm` must load from `node_modules`).

## Fonts

All SIL OFL 1.1, bundled in `src/assets/fonts/devanagari` with their licences, listed in `src/assets/fonts/manifest.json`:

| Font | Use |
|---|---|
| Noto Sans Devanagari (variable, wght 400 / 700) | Text, titles, **all numerals** |
| Hind Medium / SemiBold (Indian Type Foundry) | Tracing and model letters |

Hind draws Devanagari digits like Latin ones, so numerals always use Noto (`fontFor` in `hindi-blocks.ts`). On the website, Baloo 2 (Devanagari subset) and Noto Sans Devanagari are loaded by `next/font` (self-hosted).

## Drawing blocks

`src/lib/sheets/hindi-blocks.ts`: 4-line guide (upper-matra line dashed, **shirorekha line strong blue**, baseline, lower-matra line dashed; positions measured from the font), `deva()` model / trace letters (trace = dashed outline of the real glyph on a pale fill), `practiceRowHi()`. Letter body sizes: Nursery 40 mm, LKG 24 mm, UKG 17 mm.

## Testing

- `/admin/hindi/test`: every swar, vyanjan, matra on क, the क barakhadi, conjuncts, tracing style and words, plus the checks below.
- `npm test` runs `src/lib/hindi/shaping.test.ts`: structural checks (ि before क, conjuncts are one glyph, half स in स्व, reph in कर्म, no missing glyphs) and a fingerprint of every test string's outlines (`__snapshots__/shaping.json`). If a font or HarfBuzz update changes the outlines, check the test page, then `UPDATE_SNAPSHOTS=1 npm test`.
