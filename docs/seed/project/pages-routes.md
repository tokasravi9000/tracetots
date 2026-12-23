---
title: Pages & routes
order: 2
autoKey: routes
---
## Notes

Access levels come from `src/proxy.ts` (optimistic) and the data access layer `src/lib/auth/dal.ts` (`requireUser`, `requireAdmin`). That second check is the one that counts: every admin page and admin action calls `requireAdmin()` itself.

## Festival pages

- `/festivals`: every festival with its sheet count. `/festivals/<festival>`: the festival hub (Christmas: "Free Christmas printables"). `/festivals/<festival>/<collection>`: the library fixed to that festival's sheets in one activity, e.g. `/festivals/christmas/tracing-worksheets`, `/festivals/christmas/coloring-pages`. All come from `src/config/festivals.ts`; unknown slugs are 404. The home page shows a festival block under the hero while a festival is on. See [[festivals]].

## Search box (home page and header)

- **Home page:** a big search box in its own band right under the hero, centred, soft peach, headed "Find the right worksheet" ("Search 1,958 worksheets: letter A, snowman, counting…": the count is published English sheets), with **Popular** chips under it: the festival on now first (Christmas), then Letter A, Counting 1–10, Colouring pages, Dot-to-dot, Name tracing (`POPULAR` in `src/app/page.tsx`).
- **Header:** a magnifier button on every page (desktop and phone) opens the same box in a panel under the header (`src/components/search/header-search.tsx`). Escape or choosing something closes it.
- **Suggestions while typing** (from 2 letters, one request per pause in typing): up to 4 **pages** (activities, types of sheet, ages, makers, maths, How to Draw, workbooks, festival pages, Hindi in India only: `buildPageIndex()` / `matchPages()` in `src/lib/search/pages.ts`), up to 5 **sheets** (most downloaded matches, same matching as the library, the visitor's languages: `suggestWorksheets()`), and "Search all worksheets for …". Enter with nothing chosen opens `/worksheets?q=…`. Keyboard: ↑ ↓ Enter Escape; it is an ARIA combobox and announces the number of suggestions. Code: `src/components/search/search-box.tsx`.
- **API:** `GET /api/search/suggest?q=` (`src/app/api/search/suggest/route.ts`), rate-limited (`LIMITS.suggest`: 600 an hour per IP), `Cache-Control: private, max-age=60`. **The search text is never logged or stored**: parents may type a child's name. (A report of searched words is planned for Admin, counting only known words.)
- **Header space:** the search button takes room, so **Parent Corner** shows in the bar only from 1280 px and only when no festival is on; otherwise it is in the Worksheets menu (Browse column). Checked with no overflow at 1024, 1100, 1280 and 1440 px.

## Maths pages

- `/make/maths`: the maths sheet maker. Takes a preset from the URL: `?op=divide&level=5&seed=42`, `?op=mixed&grade=class-3`, `?tables=6,7,8`, `?words=1`.
- `/maths`: maths index (topics, classes, samples).
- `/maths/<topic>`: six topics (`addition-worksheets`, `subtraction-worksheets`, `multiplication-worksheets`, `division-worksheets`, `subtraction-with-borrowing-worksheets`, `multiplication-tables-worksheets`).
- `/maths/<topic>/<class>`: e.g. `/maths/division-worksheets/class-3`; only the classes listed in the topic's `grades` (others 404). Content is in `src/config/maths-pages.ts`.

## Library search

The search box on `/worksheets`, category, age and Hindi pages (`?q=`, `listWorksheets` in `src/lib/worksheets/queries.ts`) matches **every word** of the search, in any order, anywhere in the title, subtitle, description, tags or skills (`searchWhere()`; words from `searchTerms()` in `src/lib/search/terms.ts`). Filler words are dropped (free, worksheets, printables, kids, for, the…), US "color" matches "colour", and a final "s" is dropped ("pages" finds "colouring page"). So "free christmas colouring pages" finds the Christmas colouring pages. Before 2026-12-23 the whole search had to appear as one phrase ("christmas colouring" found nothing). A search for **one letter** (`d`, `letter d`, `alphabet d`, any case) finds only the sheets about that letter: "Trace the letter D", "D is for dog", "Dot marker: letter D", "Playdough mat: letter D" (about 9 per letter). Otherwise "d" would match every sheet with a d in it.

The library's search box is the same box as on the home page (`SearchBox` with `embedded`), inside the filter form: it suggests pages and sheets while typing, and choosing one opens it. Enter, the **Search** button or "Search for …" search the library **with the chosen filters** (age, type, skill, sort), e.g. `?q=maze&skill=fine-motor`. Changing a filter applies it straight away (`src/components/sheets/library-form.tsx`); the **Show sheets** button only shows without JavaScript. This works on every page with the filter panel (all worksheets, activities, ages, sections, festival collections).

**Focus style:** the search box shows focus by darkening its whole border, not with the blue ring the rest of the site uses (the input turns that ring off with an inline style, because the site-wide `:focus-visible` rule in `globals.css` is not in a CSS layer and wins over Tailwind's `outline-none`).
