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

Each section has its own page below (generated from the code when the docs were seeded).

## Review queue (Admin → Review queue)
Generated sheets wait here as PENDING_REVIEW until an admin approves them. Nothing here is public.
- **48 sheets per page**, oldest first. **Type of sheet** filter (with counts) narrows it to one section, e.g. only Counting.
- **Select many:** tick a sheet's box (top-left of each card); **shift-click** another box to select everything in between; **Select all on this page**; then **Select all N waiting** (or **in <type>**) to include every page.
- **Approve N** / **Reject N** act on the selection in one go (with a confirmation). Each card still has its own Approve / Reject / Edit.
- **Safety rules are the same for one or many** (`src/lib/admin/publish-guard.ts`): Hindi sheets need their word lists reviewed (Admin → Hindi), How to Draw sheets need their drawing reviewed (Admin → Drawings; reviewing a drawing publishes its sheets). Sheets that can't be published yet are skipped and listed with the reason; the rest are published.
- Code: `bulkReviewAction` in `src/lib/admin/actions.ts`, page `src/app/admin/review`, UI `src/components/admin/review-queue.tsx`.

## Languages

- Content languages live in `src/config/languages.ts` (English and Hindi on; Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada listed but off). Adding one is a config change: no schema change.
- `Worksheet.language` / `script` / `subtitle`, `Pack.language` / `script` and `Section.language` / `nativeName` are plain strings.
- A generator sets `language` (default `"en"`); its sheets get the matching script. Non-English titles are shown with `lang="…"` and an English `subtitle` ("स्वर अ – Hindi vowel A tracing").
- Library filter: `?lang=hi`. Hindi hub: `/hindi`. The site UI stays in English.
- Fonts on the website: Baloo 2 (with its Devanagari subset) for headings, Noto Sans Devanagari as the body-text fallback; both self-hosted by `next/font`.

## Sheet makers

`/make/name-tracing` and `/make/counting` build a PDF on the fly. **The typed child's name is never stored or logged.** Free users get `LIMITS.freeMakerPerMonth` (3) per month (`consumeMakerQuota`).

### Blank handwriting paper

`/make/blank-paper` (`src/lib/sheets/blank-paper.ts`, `POST /api/make/blank-paper`): ruled paper with nothing to trace. Options: line size (extra large 15 mm, large 11 mm, medium 8.5 mm, small 6 mm from top line to baseline), lines (dashed middle / with a dotted tail line / two lines), top of page (name and date / picture box / lines only), blue or grey lines, red margin on or off, A4 or US Letter. The live preview uses the same template as the PDF. **Free for everyone, no account and no monthly quota** (nothing personal is on the sheet); limited to 60 an hour per account or IP (`LIMITS.blankPaper`) and not recorded in `Download`. School members get their school footer.
