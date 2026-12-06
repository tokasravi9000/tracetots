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
