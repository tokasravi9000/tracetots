---
title: Festivals (Christmas…)
order: 24
---
Festival pages and the home page festival block. Code: `src/config/festivals.ts` (the list), `src/lib/festivals/queries.ts`, `src/components/festivals/festival-parts.tsx`, `src/app/festivals/`.

## What visitors see

- **Home page:** while a festival is "showing" and has published sheets, a block sits straight under the hero: heading, sheet count, chips for each collection (Tracing · 50, Colouring pages · 48…), four sheets (the most downloaded one from each collection) and **See all Christmas printables**. Outside its dates, or with no published sheets, the block is not there.
- `/festivals`: every festival, with its sheet count (linked from the footer: "Festival worksheets").
- `/festivals/<festival>` (Christmas: "Free Christmas printables"): chips, then four sheets per collection with "See all N", and an "About these printables" section.
- `/festivals/<festival>/<collection>`: the full library (search, age and type filters, pages) fixed to the festival's sheets in one activity. Christmas has `tracing-worksheets`, `coloring-pages`, `counting-worksheets` and `puzzles`.
- Festival pages stay online all year and are in the sitemap, so they can rank before next season.

## Where visitors find it

While a festival is on (its `show` dates) and has published sheets, everything below appears by itself and disappears after:

| Where | What | Code |
|---|---|---|
| Top menu bar | Icon + highlighted "Christmas" link after Worksheets. **From 1280 px only**: below that the bar has no room (it pushed "Create free account" off a 1024 px screen). While it shows, Parent Corner moves into the Worksheets menu to make room | `main-nav.tsx` |
| Home search box | The festival is the first **Popular** chip, and festival words suggest its pages | `src/app/page.tsx`, `src/lib/search/pages.ts` |
| Worksheets dropdown | "Christmas printables · 233 free sheets" first in the Browse column | `main-nav.tsx` |
| Phone menu | "On now" group at the top | `main-nav.tsx` |
| Every page | Slim yellow banner under the header: "Christmas printables are here: 233 free sheets →", with a close button. Closing is remembered on the device per festival and year (`tt-festival-banner:<slug>:<year>` in local storage), so it comes back next year. Not shown in the admin or on the festival's own pages | `festival-banner.tsx`, `FestivalBanners` in `site-header.tsx`, root layout |
| Activity and section pages | A box to the matching collection, e.g. Letter tracing → "Christmas tracing worksheets → 50 free sheets". Not on a festival's own section (Christmas tracing) | `CategoryFestivalCallouts` |

All year (not only during the festival):
- **Search:** a search with one of the festival's `keywords` (christmas, xmas, santa, snowman/snowmen, reindeer…; plurals match) shows "See all Christmas printables →" above the results. With an activity word it goes straight to that collection: "christmas colouring" → Christmas colouring pages, "santa tracing" → tracing. `festivalForQuery()`, `SearchFestivalCallout`.
- **Christmas sheet pages:** "More Christmas printables" (4 most downloaded, not the sheet itself) above "You might also like". `festivalForTags()`, `MoreFestivalSheets`.

All of these read `getFestivalLinks()` / `getShowingFestivals()` (cached for an hour), so they switch on and off within an hour of the dates.

## Which sheets belong to a festival

By **tag**. Every sheet made from a festival's pictures carries the picture theme as a tag (`christmas`), and the Christmas tracing section adds it too. `Festival.tags` lists the tags (any of them matches); each collection picks one activity (`category`). Counting: `getTaggedSheets()` and `getTaggedCounts()` in `src/lib/worksheets/queries.ts` (cached, tag `worksheets`); the library takes a fixed `tags` filter.

## When the home page shows it

`Festival.show` is a list of windows, both ends included, in UTC:
- `"MM-DD"` to `"MM-DD"` repeats every year (may run over New Year: `12-20` to `01-06`). Christmas: `11-01` to `12-26`.
- `"YYYY-MM-DD"` to `"YYYY-MM-DD"` is one year only, for festivals that move (Diwali, Easter, Eid, Holi): add a new window each year.

The home page reads the list through `getShowingFestivals()`, cached for an hour, so a festival appears or disappears within an hour of its window opening or closing. Tests: `src/config/festivals.test.ts`.

## Adding a festival

1. Draw its pictures into `public/art/<theme>/` (see [[picture-library]]), add them to `manifest.json` (`npm run art:check`), and add the theme to `SEASONAL_THEMES` and `THEME_WORDS` in `src/lib/art/library.ts`.
2. Generate its sheets: **Admin → Generate**, pick the sections and the theme, or `npm run generate:bulk -- --sections=colouring-pages,colour-by-number,dot-to-dot,counting,add-subtract,matching --themes=<theme>`. Colouring, colour by number, dot-to-dot, counting, picture sums and number matching make sets for every seasonal theme by themselves; tracing needs a section like `christmas-tracing`.
3. Add an entry to `FESTIVALS` in `src/config/festivals.ts`: slug, tags, show windows, H1/titles/descriptions (meta descriptions up to 170 characters; the test checks), home text, three pictures (the first is the menu icon), menu label, banner text, search keywords (lower case) and its collections. Write British spelling: the pages show US spelling to US visitors.
4. Add a Changelog entry.

## Christmas

- 15 pictures in `public/art/christmas/` (CC0, drawn for TraceTots): bell, candy cane, Christmas tree, gingerbread man, holly, mitten, ornament, reindeer, Santa hat, Santa, sleigh, snowflake, snowman, stocking, wreath.
- 233 sheets: Christmas tracing 50, colouring pages 30, colour by number 18, dot-to-dot 18, counting 60, picture sums 45, number matching 12.
