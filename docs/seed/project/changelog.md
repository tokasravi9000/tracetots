---
title: Changelog
order: 13
---
Newest first. Each entry: date, what changed, why.

## 2027-01-01: ads.txt for Google AdSense
- **What:** new `public/ads.txt` with the AdSense publisher line for pub-3333128689098285, served at `/ads.txt` (plain text, no cookies: excluded from the proxy). See [[seo]].
- **Why:** AdSense reported that the site had no ads.txt file; without it ad earnings can be limited.

## 2026-12-23: Select all / Unselect all in Generate, Publish all in Worksheets
- **What:** Admin → Generate has **Select all** and **Unselect all** buttons (with "n of N selected") for sections and for picture themes, instead of the single "All sections" box. Admin → Worksheets has a **Publish all N** button that publishes every draft and sheet waiting for review matching the current search / status / job, across all pages, after a confirm click. Rejected sheets are left alone; sheets from unreviewed Hindi lists or drawings are skipped and listed, same as the Review queue. See [[worksheets-generators]].
- **Why:** asked for a quick way to tick and untick all boxes when generating, and to publish everything with one button instead of one sheet at a time.

## 2026-12-23: Home search in its own section
- **What:** the home page search box and its Popular chips moved out of the hero into a separate full-width band under it ("Find the right worksheet", soft peach background, centred). The hero keeps the title, the two buttons and the name demo. See [[pages-routes]].
- **Why:** asked to show the search in a separate hero section so it stands out.

## 2026-12-23: Library search box with suggestions, filters apply at once, no blue focus ring
- **What:** the search box on the worksheets pages (all worksheets, activities, ages, sections, festival collections) is now the same box as on the home page: suggestions of pages and sheets while typing. Enter or "Search for …" searches with the chosen age, type, skill and sort kept. Changing a filter applies it straight away; "Show sheets" only shows without JavaScript. The search box (home, header and library) no longer gets the blue focus ring inside it when clicked; the box border darkens instead, so keyboard users still see focus. See [[pages-routes]].
- **Why:** asked for the worksheets page search to work like the home page one, and for the blue border on click to go.

## 2026-12-23: Search box on the home page and in the header
- **What:** a big search box in the home page hero with suggestions while typing (pages such as "Christmas printables" or "Colouring pages", plus up to 5 sheets with thumbnails, plus "Search all worksheets for …"), keyboard and screen-reader support, and Popular chips under it (the festival on now first). A magnifier button in the header opens the same box on every page. New route `GET /api/search/suggest` (rate-limited, the search text is never logged or stored). The library search now matches every word in any order instead of the exact phrase, ignores filler words (free, worksheets, kids…), matches US "color" to "colour" and drops a final "s": "christmas colouring" went from 0 to 30 sheets; single-letter searches are unchanged. To fit the search button, Parent Corner moved into the Worksheets menu below 1280 px and while a festival link is in the bar. Tests: `src/lib/search/pages.test.ts`, `terms.test.ts`. See [[pages-routes]], [[festivals]].
- **Why:** asked for a Google-style search on the home page so parents find sheets quickly. Multi-word and US-spelling searches used to find nothing.

## 2026-12-23: Festival links across the site
- **What:** while a festival is on, it now shows in the top menu (from 1280 px), first in the Worksheets dropdown, at the top of the phone menu, as a closable banner under the header on every page (remembered per festival and year; not in the admin or on the festival pages), and as a box on matching activity and section pages (Letter tracing → Christmas tracing worksheets). All year: searches for festival words (christmas, santa, snowman…) show a "See all Christmas printables" box above the results (straight to the collection when the search names an activity, e.g. "christmas colouring"), and every Christmas sheet's page has "More Christmas printables". New festival fields: `navLabel`, `banner`, `keywords`. Tests for search matching. See [[festivals]].
- **Why:** asked to make the festival pages easy to find; before this they were only reachable from the home page block and the footer.

## 2026-12-23: Christmas sheets and festival pages
- **What:** 15 new Christmas pictures in `public/art/christmas/` (CC0, drawn for TraceTots) and 233 Christmas sheets ready to generate: a new **Christmas tracing** section (50: words with a picture, "Merry Christmas", word lists, pre-writing lines) plus Christmas sets of colouring pages (30), colour by number (18), dot-to-dot (18), counting (60), picture sums (45) and number matching (12), all tagged `christmas`. Seasonal pictures are opt-in (`loadArt({ seasonal: true })`), so no existing sheet changes: checked by drawing all 4,098 existing sheets before and after (0 changed, 0 removed). Pictures can be marked `proper` in the manifest ("Colour Santa"). New festival pages from `src/config/festivals.ts`: `/festivals`, `/festivals/christmas` ("Free Christmas printables") and `/festivals/christmas/{tracing-worksheets,coloring-pages,counting-worksheets,puzzles}`, in the sitemap with breadcrumbs and JSON-LD; footer link "Festival worksheets". The home page shows a festival block under the hero while a festival is on (Christmas: 1 Nov to 26 Dec) and has published sheets. The library takes a fixed `tags` filter; `PageIntro` titles may be elements (for US spelling). `lineRows()` moved out of Pre-writing for reuse (same output). Tests: `festivals.test.ts`, `christmas.test.ts`. **To go live:** generate with `npm run generate:bulk -- --sections=christmas-tracing,colouring-pages,colour-by-number,dot-to-dot,counting,add-subtract,matching --themes=christmas` (or Admin → Generate with the Christmas theme). See [[festivals]], [[picture-library]], [[worksheets-generators]].
- **Why:** asked for Christmas printables (tracing worksheets, colouring pages) and a place on the home page where festival and event worksheets show while the festival is on, so parents find them easily.

## 2026-12-07: Maths sheets as images (PNG)
- **What:** the maths maker has **Download as image (PNG)** next to the PDF button. It saves the sheet and the answer key as separate 200 dpi PNG files (one per page), drawn the same way as the PDF. It needs sign-in and counts as one sheet download, like the PDF. **Generate new sheet** now shows "✓ New sheet ready: n of m questions are new" under the button for 5 seconds. Question numbers on maths sheets are now centred on the middle of each question (beside the sum, the column of numbers, the pictures or the lines of a word problem) instead of sitting in the top-left corner. `makerResponse` can return images for any maker (`?as=png`); PDF downloads of the other makers are unchanged. See [[worksheets-generators]].
- **Why:** asked for image downloads on the maths page (parents who print from a phone or share in a chat), for a sign that a new sheet was made, and for the question numbers to line up with the middle of each question.

## 2026-12-06: Maths worksheet maker and maths pages
- **What:** new maker at `/make/maths`: addition, subtraction, multiplication and division in 6 levels each (Nursery to Class 5) plus mixed sheets by class; 10/20/30 questions; horizontal or column layout, picture sums for the youngest and long division for division levels 5–6; optional word problems in Indian settings; name/date line; A4 or Letter; **Generate new sheet** (seeded, so a sheet can be made again), which repeats at most 5 questions from the sheet before it, unless the level has too few questions for that (then the maker says so). Live preview of every page; the PDF has the answer key as its last page. Sign-in needed to download, with its own monthly count (`MakerKind.MATHS`, `DownloadKind.MATHS`, migration `20261206120000_maths_maker`: run `prisma migrate deploy`). Hindi instructions are written but hidden (`HINDI_REVIEWED = false`) until reviewed. New SEO pages: `/maths`, 6 topic pages and 25 topic × class pages with sample sheets, breadcrumbs, related links, JSON-LD and sitemap entries; linked from the menu, footer and the Counting & maths page. `seeded()` moved to `src/lib/maths/random.ts`. Unit tests cover question rules, every layout fitting on the page, and page text. See [[worksheets-generators]], [[seo]], [[pages-routes]].
- **Why:** asked for a maths worksheet generator for Nursery to Class 5 with answer keys, plus landing pages for searches like "division worksheets for class 3". Hindi stays hidden because Hindi content is never published unreviewed.

## 2026-12-06: Searching for one letter finds that letter's sheets
- **What:** a library search for a single letter (`d`, `letter d`, `alphabet d`) now returns only the sheets about that letter (capital and small tracing, "D is for…" pictures, dot marker and playdough mat: 9 for D) instead of every sheet with that letter anywhere in its text (1,512 for "d"). Other searches are unchanged. See [[pages-routes]].
- **Why:** reported that typing D in the search box showed other letters' sheets.

## 2026-12-06: Download as image (PNG)
- **What:** worksheet and How to Draw pages have **Download as image (PNG)** under "Download sheet" for one-page template sheets (about 2,215 of 2,220). It uses the same download route and rules as the PDF (`format: "png"`), counts as a download, and returns a clean 200 dpi PNG drawn from the same page as the PDF, stored after the first request. Uploaded sheets and multi-page workbooks stay PDF only. Stored PNGs are cleared on rebuild, PDF re-upload and delete. `paperDoc()` and `specReviewed()` in `src/lib/generators/common.ts` are now shared by the PDF and the image. See [[worksheets-generators]].
- **Why:** asked for a download-as-image option, e.g. for parents who print from a phone or share a sheet in a chat. Drawn from the template (not by converting the PDF) so no new packages were needed.

## 2026-12-06: Pinterest domain verification
- **What:** `p:domain_verify` meta tag added through `verification.other` in the root metadata (`src/app/layout.tsx`), so it is on every page including the home page. See [[seo]].
- **Why:** asked to verify tracetots.in with Pinterest.

## 2026-12-03: Admin reports
- **What:** new **Admin → Reports** (`/admin/reports`): KPI cards compared with the previous period, and Users, Downloads, Worksheets and Regions tabs with charts by day/week/month, breakdowns, a searchable and sortable users table, top 20 sheets and sheets with no downloads. A shared date range (Today, 7/30/90 days, This year, Custom) is kept in the URL, and every table has **Export CSV** with all matching rows. New columns `Download.region`, `User.lastLoginAt` and `Worksheet.viewCount` (with a page-view ping), plus indexes on `Download.createdAt` and `User.createdAt` (migration `20261203185932_admin_reports`, which also fills in the region of older downloads). All downloads now go through `recordDownloads()`, so pack and "all formats" downloads raise `downloadCount` too (they didn't before), and a pack no longer counts its unpublished sheets. The admin layout now also checks the admin role. The "Plans & prices" tab is now "Prices" so all 16 admin tabs still fit on one line. `npm run reports:seed` adds fake users and downloads locally. See [[admin-reports]].
- **Why:** asked for reports on users, downloads, worksheets and regions to see what is used and what isn't. The layout check means a new admin page can't be left open by forgetting `requireAdmin()`.

## 2026-12-02: Google Tag Manager with a cookie choice
- **What:** the Google tag (GTM-PR32MBTJ, `src/lib/analytics/consent.ts`) is in `<head>` on every page, with Google consent mode: analytics is off (`analytics_storage: denied`) until the visitor clicks **Allow analytics** in the new cookie banner; advertising storage is always denied. The choice is kept in local storage (`tt-cookie-consent`) and can be changed on `/cookies`. Cookie, privacy, About and footer text no longer say "no tracking".
- **Why:** asked to add the Google tag. UK/EU rules need a yes before analytics cookies, and the site's "no trackers" promise would otherwise be untrue.

## 2026-12-02: Blank handwriting paper generator
- **What:** new maker at `/make/blank-paper`: printable lined paper in four line sizes, dashed middle line, tail line or plain two lines, name/date or picture box at the top, blue or grey lines, margin on/off, A4 or US Letter, with a live preview. Free with no sign-in or monthly quota (rate-limited). Linked from the "Make a sheet" menu, phone menu, footer, home page and sitemap. See [[worksheets-generators]].
- **Why:** asked for a blank handwriting paper generator; it's a common search for parents and teachers and needs no personal data, so it doesn't need an account.

## 2026-12-02: Review queue: select many and approve at once
- **What:** checkboxes on every sheet, shift-click ranges, "Select all on this page" and "Select all N waiting", then **Approve N** / **Reject N** in one click. The queue shows 48 sheets per page with a "Type of sheet" filter (it used to load all ~600 with images). Bulk and single approve now share one safety check (`publish-guard.ts`), which also blocks How to Draw sheets whose drawing isn't reviewed (single approve and the edit form only checked Hindi lists before). Skipped sheets are summarised with the reason.
- **Why:** approving sheets one by one was slow; the drawing check closes a gap in the "review drawings before publishing" rule.

## 2026-12-02: Admin menu shows every section
- **What:** the admin tab bar stays one underlined line, with smaller text and spacing so all 14 sections fit from 1024 px wide (on phones it still scrolls sideways). A two-line pill version was tried first and dropped: the one-line look was preferred.
- **Why:** with 14 sections, Parent Corner, Agents and Docs were off the right edge even on wide screens, so the new Parent Corner admin was hard to find.

## 2026-12-02: TinyMCE editor and SEO fields for Parent Corner
- **What:** articles are written in a self-hosted TinyMCE 7 editor (headings, lists, tip-box quotes, links, tables, image upload by button, drag-and-drop or paste) instead of Markdown; the body is stored as cleaned HTML. New **Search (SEO)** section: SEO title, meta description, focus keywords with ✓/✗ checks (title, description, link, first paragraph, heading, count), length counters and a live Google preview. Keywords go into the Article structured data, not a meta keywords tag. New columns `seoTitle`, `seoDescription`, `focusKeywords`. See [[parent-corner]].
- **Why:** asked for TinyMCE to write articles and for meta text and keyword fields.

## 2026-12-02: Smaller header text, flag-only region button
- **What:** header links, menu buttons, Sign in and "Create free account" use slightly smaller text (0.9rem) with tighter spacing; the header region switcher shows only the flag (its accessible label still names the region and currency). Footer and phone menu still show the country name.
- **Why:** the header text was too big and filled the whole bar.

## 2026-12-02: Parent Corner (articles for parents)
- **What:** new section at `/parents` with topics, article pages (cover, worksheet / pack / workbook / How to Draw cards in the text, "Keep reading", Article structured data), a home page row, header, phone menu, footer and sitemap links. Admin → Parent Corner: Markdown editor with live preview, cover and in-text image upload, card picker, draft / publish / schedule / unpublish / delete. Text is sanitised (no scripts or embeds). Hindi articles show in India only. New `Article` table. See [[parent-corner]].
- **Why:** asked for a place to share articles; "Parent Corner" was chosen as the name because parents instantly see it's for them.

## 2026-12-01: Hindi worksheets only for visitors in India
- **What:** outside India (region UK, USA or EU) Hindi is hidden from menus, footer, home page, New rows, account picks, the worksheet library and its filters, activity chips and the name maker; India sees everything as before. Direct Hindi links keep working and stay in the sitemap. Related sheets now match the sheet's language. See [[regions-pricing]].
- **Why:** asked not to show Hindi worksheets to people outside India, where they are not useful.

## 2026-11-20: Fix "unstable value new Date()" on /workbooks and a build failure
- **What:** `/workbooks` now calls `connection()` before checking today's date for seasonal books, so that part renders per request. The header menus no longer read the URL themselves (`NavDropdown` gets `pathname` from its parent), which had stopped `next build` while prerendering.
- **Why:** Next 16 (cacheComponents) refuses the current time and the URL during prerendering unless the page opts into request-time rendering.

## 2026-11-19: Prices in the visitor's local currency, USD elsewhere
- **What:** location detection now reads the geo header of any common host (Vercel, Cloudflare, CloudFront, App Engine, Fastly, or `x-country-code` from your own proxy), not only Vercel. UK visitors see GBP, EU visitors EUR, India INR, and **every other country USD**. A region set automatically keeps following the location (new `tt-region-auto` cookie, listed on /cookies) until the visitor picks one in the switcher or signs in with a saved region. `DEV_GEO_COUNTRY` in `.env` fakes a country locally. Tests added for header reading and the USD fallback.
- **Why:** asked to show prices in the visitor's local currency and dollars for everyone else; detection only worked on Vercel, and a wrong first guess (from the browser language) never corrected itself.

## 2026-11-19: Shorter header with menus
- **What:** the desktop header now has **Worksheets ▾** (one panel: All worksheets, New, Hindi, Workbooks · by age · by activity), **Workbooks**, **Make a sheet ▾** (name tracing, counting) and **Pricing**. Signed-in users get one **Account ▾** menu (My account, Saved sheets, Admin, Sign out) instead of three links. "Create free account" shows again from 640 px. The phone menu is unchanged (it lists everything, including New). Shared component `src/components/layout/nav-dropdown.tsx`; menu contents in `src/lib/content/nav.ts` (`BROWSE_NAV`, `MAKE_NAV`).
- **Why:** the bar had seven links plus region and account links and was full; new sections (Workbooks, How to Draw, Fine motor) need a place without crowding it.

## 2026-11-19: Worksheet filter bar aligned
- **What:** the search and filter bar on `/worksheets` (and activity, section and age pages) now shows search on its own row and all filters plus "Show sheets" in one even row on large screens; on tablets the button is full width.
- **Why:** with five filters the bar broke onto a second row, leaving "Sort by" under the search box.

## 2026-11-19: Weekly sheet maker and Workbooks in the menu
- **What:** new rule-based agent **Weekly sheet maker** (`sheet-maker`, Mondays 02:00 UTC, switched on): queues up to 50 new sheets per section into the review queue (`queueNewSheets`, CREATE_DRAFT). "Workbooks" added to the header and mobile menu; the scissor-cutting, cut-and-paste and fine-motor section pages show their workbook with price and buy button. The desktop bar no longer shows "New" (it stays in the mobile menu and footer); "Create free account" shows from 1280 px; on phones the region switcher moved into the menu (it made the page scroll sideways).
- **Why:** asked for weekly automatic sheets, and the Scissor Cutting Skills Workbook was hard to find.

## 2026-11-19: How to Draw
- **What:** step drawing SVG format (`<g id="step-N">` layers) with 40 original drawings, a `Drawing` table and Admin → Drawings (upload with clear rejections, step reorder, details, rule checks, format previews, review → publish); generator with six formats (steps, steps + practice, trace and draw, grid, finish the other half, colour it): 182 sheets, waiting for review; 7 drawing workbooks incl. 4 seasonal mini books shown by season and region; `/how-to-draw` hub and drawing pages with a "Show me the steps" player and Premium "download all formats"; home row; content agent (draft "needs new SVG" tasks) and drawing checks in the quality agent; tracked keywords for Insights. See [[how-to-draw]].
- **Why:** step-by-step drawing is one of the most searched printable activities for ages 3–6, and it builds pencil control and confidence.

## 2026-11-19: Fine motor skill sections and workbooks
- **What:** 10 new sections in a new "Fine motor skills" category (scissor cutting levels A–G, cut and paste, colour within the lines, dot marker, playdough mats, lacing cards, paper folding, cut-apart puzzles, sequencing and patterns, emotions and life skills): 413 sheets generated in A4 and US Letter; a `check` hook on generators that refuses cutting sheets with thin cut lines, cut lines within 15 mm of the edge or no safety note; 5 workbooks (cover with name space, parent guide, contents, "I did it!" tracker, certificate) sold as `workbook` packs; `/skills/fine-motor`, `/skills/<section>`, `/workbooks`; home rows; "All skill sections" in Admin → Generate and `generate:bulk --skills`; first rule-based **Quality check** agent (`checkSkillSheets` tool). See [[skill-sections]] and [[workbooks]].
- **Why:** cutting and hand-strength practice is what parents and teachers look for next to tracing; workbooks give a ready path to buy or use with Premium.

## 2026-11-19: Regions and regional pricing
- **What:** region selector (UK, USA, EU, India) with SVG flags in the header and footer; geo detection in `proxy.ts`, cookie + profile; local class names, spelling (US Letter PDFs use American spelling) and default paper per region; `/uk`, `/us`, `/eu`, `/in` with hreflang; clean local prices per region (`src/config/prices.ts`, Admin → Plans & prices); GBP/USD/EUR on Stripe and INR on Razorpay with automatic provider prices; checkout currency checked against the billing country (friendly message + local price, webhook flag); subscriptions keep their price; tax notes per region and optional Stripe Tax. See [[regions-pricing]].
- **Why:** families in the UK, USA, EU and India expect their own currency, paper size, spelling and class names, with fair local prices.

## 2026-11-19: Hindi number sheets fixed
- **What:** number-name sheets size their numeral column for the widest numeral (१००) and shrink the letters only as far as needed to fit a model plus at least one tracing copy of the longest name; the count-and-write key shows each Hindi numeral with its English number underneath. All 60 number sheets rebuilt.
- **Why:** "१००सौ" ran together, long names (निन्यानवे, छियानवे) lost their tracing copies, and the key read "१०10" (reported by Ravi).

## 2026-11-19: Hindi ु matra list fixed
- **What:** removed उल्लू from the छोटे उ की मात्रा (ु) words and added कुत्ता (dog picture); rebuilt the matra, matching and colouring Hindi sheets (172) and added the new कुत्ता colouring sheet. Saving a matra list now refuses words without that matra; `npm test` checks the word lists. `sheets:rebuild` also refreshes titles and descriptions.
- **Why:** उल्लू starts with the vowel उ and only has the ू matra, so it taught the wrong matra (reported by Ravi).

## 2026-11-19: Hindi worksheets (phases 2–5)
- **What:** HarfBuzz Devanagari shaping with bundled OFL fonts (Noto Sans Devanagari, Hind); 4-line Hindi guides and dotted real-glyph tracing; `/data/hindi` content with native-speaker review flags (ContentList table for admin edits); 10 Hindi generators (494 sheets, all in the review queue until reviewed); publish guard for unreviewed lists; `/admin/hindi` (review, edit, syllabus, publish ready), `/admin/hindi/test`, `/admin/hindi/strokes`; shaping regression test; Hindi name maker with transliteration and on-screen keyboard; `/hindi`, `/hindi/<type>`, `/hindi/<class>`, `/hindi/<type>/<class>` with SEO titles; sitemap; Hindi starter pack (unpublished).
- **Why:** Hindi sheets for Indian families and schools, with correct Devanagari and a native-speaker check before anything goes live.

## 2026-11-18: Multi-language foundation (Hindi phase 1)
- **What:** `src/config/languages.ts`; `script` + `subtitle` on Worksheet, `language` + `script` on Pack, `language` + `nativeName` on Section; generators declare a language; library "Language" filter (`?lang=`); "Hindi" in the header and footer; `/hindi` page; "Hindi worksheets · हिंदी वर्कशीट" block on the home page; Devanagari web fonts.
- **Why:** first step to Hindi sheets, built so more Indian languages can be added without schema changes.

## 2026-11-18: No branding on downloaded sheets
- **What:** removed the TraceTots logo and the "tracetots.com · free printable worksheets" footer from every sheet (generators and makers); added `npm run sheets:rebuild` and re-rendered all 1,205 generated sheets. Website previews keep their watermark.
- **Why:** downloads should be completely clean for everyone, free and paid.

## 2026-11-18: Admins can open unpublished sheets
- **What:** new `/admin/worksheets/[id]/view` (large preview, details, Open PDF A4 / US Letter, Approve / Reject when pending) and admin-only `/api/admin/worksheets/[id]/pdf`. Titles and thumbnails in the worksheet list and review queue link to it; the edit page has "View sheet and PDF".
- **Why:** drafts and pending sheets linked nowhere (the public page only shows published sheets), so they could not be checked before approval.

## 2026-11-18: Agents are rule-based (free resources only)
- **What:** removed the Claude API (`@anthropic-ai/sdk`, `ANTHROPIC_API_KEY`, `AGENT_MODEL`, `AGENT_MODEL_FAST`, `AGENT_MOCK`), token and cost tracking. Agents are TypeScript rules that call the same checked tools. Daily dollar budget replaced by "max runs per day". The Insights plan drops Plausible and DataForSEO.
- **Why:** the site must run on free resources only.

## 2026-11-18: Agent framework
- **What:** `src/lib/agents` (`runAgent`, tool registry with READ / CREATE_DRAFT / PUBLISH, limits, budgets, retries, safety filter, mock mode), AgentSetting / AgentRun / AgentStep tables, `/admin/agents`, `/api/cron/agents` (every 15 min), `npm run agent:run`, `npm test`, Self-check agent, LIVE box on agent docs pages.
- **Why:** one safe, logged, budgeted way for every AI agent to run.

## 2026-11-18: Admin input fields lost their style in server pages
- **What:** the shared `field` class moved to `src/components/admin/styles.ts`.
- **Why:** imported from a `"use client"` file into a server page, it became a function reference, so inputs that combined it with other classes (pack editor, agent schedule) had no border.

## 2026-11-18: Admin docs area
- **What:** `/admin/docs` with Markdown editor, history, search, export, auto-generated pages; `npm run docs:seed`; rule in `CLAUDE.md`.
- **Why:** one place for how the site works, kept current with each change.

## 2026-11-18: Server action arguments no longer logged in development
- **What:** `logging.serverFunctions: false` in `next.config.ts`.
- **Why:** Next 16 printed server action arguments (including sign-in passwords and anything typed into forms) to the dev terminal.

## 2026-11: Monetisation
- **What:** Free / Premium / School plans, packs, Stripe (EUR) + Razorpay (INR), child profiles, school features, supply links, admin billing.
- **Why:** pay for hosting and new content while keeping a useful free library.

## 2026-11: Bulk generator
- **What:** 14 section generators, generation jobs, admin generate page, 1,000+ sheets.
- **Why:** a big, consistent library without hand-making every sheet.

## 2026-11: Full site and foundation
- **What:** browsing, downloads, makers, account area, admin, SEO; auth and design system.
- **Why:** first version of TraceTots.
