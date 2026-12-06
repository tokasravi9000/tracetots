---
title: SEO
order: 10
---
- `src/app/sitemap.ts`: all published sheets, sections, ages and static pages.
- `src/app/robots.ts`: blocks `/account`, `/admin`, `/api/` (except previews) and auth pages.
- Worksheet pages have `LearningResource` JSON-LD and canonical URLs.
- Open Graph image: `src/app/opengraph-image.tsx`.
- Site verification tags go in `verification` in the root `metadata` (`src/app/layout.tsx`). Pinterest: `p:domain_verify` under `verification.other`.
- The admin area (including these docs) sends `robots: noindex` and requires an admin login.
- Maths landing pages (`/maths`, `/maths/<topic>`, `/maths/<topic>/<class>`, 32 URLs, all in the sitemap): each has its own title, description, H1 and 120–200 words of text (from `src/config/maths-pages.ts`; `maths-pages.test.ts` checks the word counts and that titles, descriptions and H1s are unique). They show three real sample sheets drawn on the server (no client JavaScript) with a "Make this sheet" link that opens the same sheet in the maker, breadcrumbs, related links, and `BreadcrumbList` + `LearningResource` JSON-LD (`src/lib/maths/seo.ts`). Titles are absolute (no "· TraceTots") to keep them under 70 characters. The Counting & maths category page links to `/maths`.
