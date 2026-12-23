---
title: Pages & routes
order: 2
autoKey: routes
---
## Notes

Access levels come from `src/proxy.ts` (optimistic) and the data access layer `src/lib/auth/dal.ts` (`requireUser`, `requireAdmin`). That second check is the one that counts: every admin page and admin action calls `requireAdmin()` itself.

## Festival pages

- `/festivals`: every festival with its sheet count. `/festivals/<festival>`: the festival hub (Christmas: "Free Christmas printables"). `/festivals/<festival>/<collection>`: the library fixed to that festival's sheets in one activity, e.g. `/festivals/christmas/tracing-worksheets`, `/festivals/christmas/coloring-pages`. All come from `src/config/festivals.ts`; unknown slugs are 404. The home page shows a festival block under the hero while a festival is on. See [[festivals]].

## Maths pages

- `/make/maths`: the maths sheet maker. Takes a preset from the URL: `?op=divide&level=5&seed=42`, `?op=mixed&grade=class-3`, `?tables=6,7,8`, `?words=1`.
- `/maths`: maths index (topics, classes, samples).
- `/maths/<topic>`: six topics (`addition-worksheets`, `subtraction-worksheets`, `multiplication-worksheets`, `division-worksheets`, `subtraction-with-borrowing-worksheets`, `multiplication-tables-worksheets`).
- `/maths/<topic>/<class>`: e.g. `/maths/division-worksheets/class-3`; only the classes listed in the topic's `grades` (others 404). Content is in `src/config/maths-pages.ts`.

## Library search

The search box on `/worksheets`, category, age and Hindi pages (`?q=`, `listWorksheets` in `src/lib/worksheets/queries.ts`) matches the words anywhere in the title, subtitle, description, tags or skills. A search for **one letter** (`d`, `letter d`, `alphabet d`, any case) finds only the sheets about that letter: "Trace the letter D", "D is for dog", "Dot marker: letter D", "Playdough mat: letter D" (about 9 per letter). Otherwise "d" would match every sheet with a d in it.
