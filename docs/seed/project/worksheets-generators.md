---
title: Worksheets & generators
order: 5
---
## How a sheet is made

1. Each **section** has a generator in `src/lib/generators/<section>.ts`, listed in `GENERATORS` (`src/lib/generators/index.ts`).
2. `combos()` lists every unique input (age group, theme, difficulty, variant). `comboHash(section, input)` makes duplicates impossible: it is stored as `Worksheet.generationHash` (unique).
3. `spec(input).build(paper)` draws a `SheetDoc`; `runGenerator` renders A4 + Letter PDFs and a PNG preview.
4. **Generation jobs** (`src/lib/generation/runner.ts`) process plans in batches of 20, driven by the cron route `/api/cron/generate`, the admin progress page or `npm run generate:bulk`.
5. Downloaded PDFs have **no logo, footer or watermark** (free and paid). Only the website preview image is watermarked (`src/lib/sheets/preview.ts`). School members can add their own school name and logo (`applySchoolFooter`).

### Download as image (PNG)

Worksheet and How to Draw pages show **Download as image (PNG)** under "Download sheet" for one-page template sheets (`canDownloadImage` in `src/lib/worksheets/image-rules.ts`: source `TEMPLATE`, saved generation inputs, 1 page). Uploaded sheets and multi-page workbooks stay PDF only.

- Same route and rules as the PDF: `POST /api/worksheets/<id>/download` with `format: "png"` (sign-in, confirmed email, rate limit, Premium/pack check). It is recorded in `Download` like a PDF download (there is no format column).
- The PNG is drawn from the same page as the PDF (same generator, inputs and paper; US spelling on Letter), at 200 dpi (A4 1654 × 2339 px, about 75–230 KB), no watermark. Code: `src/lib/worksheets/image.ts`, `sheetPng()` in `src/lib/sheets/preview.ts`.
- Made on the first request and kept at `worksheets/<id>/sheet-a4.png` / `sheet-letter.png`. It is deleted (and redrawn next time) when the sheet is rebuilt (`npm run sheets:rebuild`), when an admin uploads a new PDF for it, or when the sheet is deleted.
- If the sheet can't be redrawn exactly as published (inputs changed, unreviewed Hindi list, failed quality check), the route answers "This sheet can only be downloaded as a PDF." and nothing is recorded.
6. After changing how sheets are drawn, run `npm run sheets:rebuild` (or `-- --section=<slug>`) to re-render stored PDFs and previews in place. Uploaded sheets are never touched.
7. `isPremiumSheet` (`src/lib/generators/premium.ts`) marks about 1 in 5 sheets Premium; the basics always stay free.

### Festival sheets

Seasonal picture themes (`christmas`) get their own sets in colouring pages, colour by number, dot-to-dot, counting, picture sums and number matching; letter, maze, pre-writing, Hindi and skills sheets never use seasonal pictures (see [[picture-library]]). Section 36 `christmas-tracing` (`src/lib/generators/christmas.ts`, 50 sheets) has word tracing with a big picture (trace, or trace and write with empty rows), "Merry Christmas" / "Happy Christmas", Christmas word lists (picture, word to trace, line to write) and pre-writing lines between Christmas pictures (`lineRows()`, shared with Pre-writing lines). Every Christmas sheet is tagged `christmas`, which is how the festival pages find them ([[festivals]]). Generate them with `--themes=christmas` (Admin → Generate has the theme too).

Each section has its own page below (generated from the code when the docs were seeded).

## Review queue (Admin → Review queue)
Generated sheets wait here as PENDING_REVIEW until an admin approves them. Nothing here is public.
- **48 sheets per page**, oldest first. **Type of sheet** filter (with counts) narrows it to one section, e.g. only Counting.
- **Select many:** tick a sheet's box (top-left of each card); **shift-click** another box to select everything in between; **Select all on this page**; then **Select all N waiting** (or **in <type>**) to include every page.
- **Approve N** / **Reject N** act on the selection in one go (with a confirmation). Each card still has its own Approve / Reject / Edit.
- **Safety rules are the same for one or many** (`src/lib/admin/publish-guard.ts`): Hindi sheets need their word lists reviewed (Admin → Hindi), How to Draw sheets need their drawing reviewed (Admin → Drawings; reviewing a drawing publishes its sheets). Sheets that can't be published yet are skipped and listed with the reason; the rest are published.
- Code: `bulkReviewAction` in `src/lib/admin/actions.ts`, page `src/app/admin/review`, UI `src/components/admin/review-queue.tsx`.

## Generate (Admin → Generate)
- **Sections:** **Select all** / **Unselect all** buttons with "n of N selected", plus the group boxes (All English, All skill sections, All Hindi). Each section can still be ticked on its own.
- **Picture themes:** "All themes" by default; untick it to choose themes, with **Select all** / **Unselect all** for the theme list.
- Hindi sheets made with "Publish immediately" still wait for review unless their word lists are reviewed (the runner checks `sheet.reviewed`).
- Code: `src/components/admin/generate-form.tsx`.

## Publish all (Admin → Worksheets)
- **Publish all N** above the list publishes every **draft** and every sheet **waiting for review** that matches the current search, status filter and generation job, across all pages (not only the 25 shown). **Rejected** sheets are never touched. A second click (**Yes, publish all**) confirms it.
- Same safety rules as the Review queue (`publish-guard.ts`): sheets from unreviewed Hindi lists or unreviewed drawings are skipped and listed with the reason. On the local database: 497 waiting, 315 published by it, 182 How to Draw sheets skipped.
- A sheet that was published before keeps its first publish date.
- Code: `publishAllAction` in `src/lib/admin/actions.ts` (filters from `adminWorksheetWhere()` in `src/lib/admin/queries.ts`), UI `src/components/admin/publish-all.tsx`.

## Languages

- Content languages live in `src/config/languages.ts` (English and Hindi on; Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada listed but off). Adding one is a config change: no schema change.
- `Worksheet.language` / `script` / `subtitle`, `Pack.language` / `script` and `Section.language` / `nativeName` are plain strings.
- A generator sets `language` (default `"en"`); its sheets get the matching script. Non-English titles are shown with `lang="…"` and an English `subtitle` ("स्वर अ – Hindi vowel A tracing").
- Library filter: `?lang=hi`. Hindi hub: `/hindi`. The site UI stays in English.
- Fonts on the website: Baloo 2 (with its Devanagari subset) for headings, Noto Sans Devanagari as the body-text fallback; both self-hosted by `next/font`.

## Sheet makers

`/make/name-tracing`, `/make/counting` and `/make/maths` build a PDF on the fly. **The typed child's name is never stored or logged.** Free users get `LIMITS.freeMakerPerMonth` (3) per month (`consumeMakerQuota`).

### Maths worksheets

`/make/maths` (`src/components/makers/maths-maker.tsx`, `POST /api/make/maths`): addition, subtraction, multiplication and division, each with 6 levels from Nursery to Class 5, plus **mixed** sheets (pick a class and which operations to mix).

- **Questions** (`src/lib/maths/generate.ts`, client-safe, unit-tested): `LEVEL_INFO[op][level]` holds each level's label, classes, layouts and question maker. All randomness goes through `seeded(seed)` (`src/lib/maths/random.ts`), so the same options + seed always give the same sheet. **Generate new sheet** picks a new seed and sends the current sheet's questions as `avoid` (keys like `add:7,5`), and the generator skips those while the level still has new ones, so a new sheet repeats **at most 5** (`MAX_REPEATS`) questions from the one before. Only levels with few possible questions repeat more, because they must: picture levels (10 questions), sums/take-away within 10 (45 questions, so a 30-question sheet repeats at least 15) and tables of 2, 5 and 10 (30). The maker then says so and suggests fewer questions. The `avoid` list goes to the download too, so the PDF matches the preview. Rules: no negative answers; division levels 1–3 never leave a remainder and nothing is divided by 0; "carrying"/"borrowing" levels always need one (checked column by column: `hasCarry`, `hasBorrow`, `borrowsAcrossZero`); no repeated questions on a sheet. Multiplication level 3 can be limited to chosen tables.
- **Word problems** (`src/lib/maths/word-problems.ts`): about 1 in 5 questions (at least 2), at the end of the sheet, in Indian settings (names, mangoes, laddoos, ₹ with Indian digit grouping). Not on picture levels.
- **Layout** (`src/lib/sheets/maths-sheet.ts`): picture, horizontal, vertical (column, with room for carries) or long division (levels 5–6 of division). It tries a few text sizes and keeps the largest one that needs the fewest pages; long sheets continue on page 2–3 with "(2)" in the title. The **answer key** is always the last page. Options: 10/20/30 questions, name/date line, A4 or US Letter. No logo or footer (school members get their school footer, as on every maker).
- **Instructions language** (`src/lib/maths/text.ts`): English and Hindi texts exist, but `HINDI_REVIEWED = false` hides Hindi in the form and the API refuses it. Flip it only after a Hindi reviewer has checked `MATHS_WORDS.hi`.
- **Account and quota:** like the other makers: sign-in to download, counted against the monthly maker quota under its own `MakerKind.MATHS` and recorded as `DownloadKind.MATHS` (migration `20261206120000_maths_maker`).
- **Download as image (PNG):** a second button next to the PDF one posts to `/api/make/maths?as=png`. Same sign-in, rate limit, monthly quota and download record as the PDF (one download either way). `makerResponse` (`src/lib/makers/respond.ts`) draws each page with `sheetPng()` at 200 dpi (the same drawing as the PDF, so the school footer is on it too) and returns one PNG, or a ZIP with one PNG per page; the browser (`use-pdf-download.ts`) opens the ZIP and saves each image as its own file, e.g. `tracetots-maths-add-482913-sheet.png` and `…-answer-key.png`. Any other maker can offer images the same way by calling its route with `?as=png`.
- **Landing pages:** `/maths`, `/maths/<topic>` and `/maths/<topic>/<class>`, see [[seo]].

### Blank handwriting paper

`/make/blank-paper` (`src/lib/sheets/blank-paper.ts`, `POST /api/make/blank-paper`): ruled paper with nothing to trace. Options: line size (extra large 15 mm, large 11 mm, medium 8.5 mm, small 6 mm from top line to baseline), lines (dashed middle / with a dotted tail line / two lines), top of page (name and date / picture box / lines only), blue or grey lines, red margin on or off, A4 or US Letter. The live preview uses the same template as the PDF. **Free for everyone, no account and no monthly quota** (nothing personal is on the sheet); limited to 60 an hour per account or IP (`LIMITS.blankPaper`) and not recorded in `Download`. School members get their school footer.
