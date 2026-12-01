---
title: Hindi worksheets
order: 6
---
## Summary

Hindi (हिंदी) sheets for Nursery, LKG and UKG: swar, vyanjan, अ से अनार, matra, barakhadi, words without matra, matching, missing letter, Hindi numbers, colouring with Hindi words, and Hindi name tracing in the name maker.

| Part | Where |
|---|---|
| Content data (letters, words, numbers) | [[hindi-content-data]] |
| How Devanagari is drawn | [[devanagari-rendering]] |
| Start dots and arrows | [[stroke-order-data]] |
| The 10 generators + name maker | [[hindi-generators]] |
| Admin | `/admin/hindi`, `/admin/hindi/test`, `/admin/hindi/strokes` |
| Public pages | `/hindi`, `/hindi/<type>`, `/hindi/<class>`, `/hindi/<type>/<class>` |

## Quality rules

1. Every word list is checked by a **native Hindi speaker** before publishing (Admin → Hindi → "Mark reviewed", with the reviewer's name).
2. Sheets made from an unreviewed list always go to the review queue; "Approve" and the edit form refuse to publish them. Un-marking or editing a list sends its published sheets back to the queue.
3. Only Devanagari inside Hindi text (no Latin or Urdu letters); list edits are validated.
4. Nursery tracing letters are at least **40 mm** from headline to baseline.
5. Stroke order is never guessed.

## Public pages and SEO

- Titles and descriptions: `src/config/hindi-seo.ts` (hindi varnamala / swar / vyanjan / matra / barakhadi / numbers worksheet, LKG / UKG Hindi worksheet, अ से अनार).
- Hindi text carries `lang="hi"`; landing pages declare `en-IN` + `x-default` alternates (the UI is English; there is no translated UI yet, so no other hreflang).
- The sitemap lists every Hindi landing page. Sitemaps have no keyword field: keywords live in each page's title and description.
- Unknown `/hindi/...` URLs show the not-found page with `noindex` (a soft 404, like the rest of the site under `cacheComponents`).

## Hindi starter pack

`prisma/seed-hindi.ts` builds "Hindi starter pack" (every swar + vyanjan trace sheet and matra set 1, 62 sheets, medium price). It is created **unpublished**: publish it in Admin → Packs after its sheets are reviewed and published.

## Not done yet (TODO)

- Agents (content, quality check, planners) learn about Hindi when they are built.
- Competitor keyword tracking: dropped (free resources only); Hindi keywords go in the hand-entered keyword list of Insights.
- 31 "letter + picture" ideas wait for pictures (words marked `art: null`).

## Who sees Hindi
Hindi worksheets are shown only to visitors whose region is India. Elsewhere they are left out of menus, lists and search, but direct links still work. Details: [[regions-pricing]].
