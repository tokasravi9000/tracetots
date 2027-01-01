---
title: SEO
order: 10
---
- `src/app/sitemap.ts`: all published sheets, sections, ages and static pages.
- `src/app/robots.ts`: blocks `/account`, `/admin`, `/api/` (except previews) and auth pages.
- `public/ads.txt`: the Google AdSense seller line (`google.com, pub-3333128689098285, DIRECT, f08c47fec0942fa0`), served at `/ads.txt` as plain text. It is left out of the proxy (`src/proxy.ts` matcher), so crawlers get it without redirects or cookies. To add another ad network, add its line to this file.
- Worksheet pages have `LearningResource` JSON-LD and canonical URLs.
- Open Graph image: `src/app/opengraph-image.tsx`.
- Site verification tags go in `verification` in the root `metadata` (`src/app/layout.tsx`). Pinterest: `p:domain_verify` under `verification.other`.
- The admin area (including these docs) sends `robots: noindex` and requires an admin login.
- Maths landing pages (`/maths`, `/maths/<topic>`, `/maths/<topic>/<class>`, 32 URLs, all in the sitemap): each has its own title, description, H1 and 120–200 words of text (from `src/config/maths-pages.ts`; `maths-pages.test.ts` checks the word counts and that titles, descriptions and H1s are unique). They show three real sample sheets drawn on the server (no client JavaScript) with a "Make this sheet" link that opens the same sheet in the maker, breadcrumbs, related links, and `BreadcrumbList` + `LearningResource` JSON-LD (`src/lib/maths/seo.ts`). Titles are absolute (no "· TraceTots") to keep them under 70 characters. The Counting & maths category page links to `/maths`.
- Festival pages (`/festivals`, `/festivals/<festival>`, `/festivals/<festival>/<collection>`; 6 URLs for Christmas, all in the sitemap): titles, descriptions and H1s come from `src/config/festivals.ts` and target what people search ("Free Christmas Printables for Kids", "Christmas Tracing Worksheets", "Christmas Coloring Pages for Kids"). Titles are absolute. The H1 is British ("colouring") and shows "coloring" to US visitors; the coloring page title carries both spellings. `BreadcrumbList` JSON-LD on every page, plus `LearningResource` on the festival hub. They stay online all year. See [[festivals]].
