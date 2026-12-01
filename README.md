# TraceTots

Printable worksheets for ages 3–6: tracing, colouring and counting. Next.js 16 (App Router, Cache Components),
PostgreSQL + Prisma 7, Auth.js v5, Tailwind CSS 4, pdf-lib.

## Getting started

```bash
cp .env.example .env          # then fill in AUTH_SECRET, FILE_SIGNING_SECRET and the SEED_* accounts
npm install
npm run db:migrate            # create tables
npm run db:seed               # taxonomy, 20 worksheets, admin/demo/user accounts
npm run dev                   # http://localhost:3000
```

Without `RESEND_API_KEY`, emails (verification, password reset) are printed in the `npm run dev` terminal.

## Where things live

| Path                    | What                                                                         |
| ----------------------- | ---------------------------------------------------------------------------- |
| `prisma/schema.prisma`  | Data model (grades as rows, per-region grade labels, A4 + Letter files)      |
| `prisma/seed.ts`        | Seed data; accounts come from `SEED_*` in `.env`                             |
| `src/lib/auth/`         | Auth.js config, data access layer (`dal.ts`), server actions, tokens, argon2 |
| `src/lib/sheets/`       | Worksheet renderer: stroke alphabet, shapes, templates, PDF + SVG writers    |
| `src/lib/storage/`      | Local (dev) and S3/R2 storage with signed URLs                               |
| `src/lib/rate-limit.ts` | Postgres-backed rate limiting                                                |
| `src/proxy.ts`          | Optimistic route protection (Next 16 "proxy", formerly middleware)           |
| `src/components/`       | UI components                                                                |

## Scripts

`dev`, `build`, `start`, `lint`, `typecheck`, `format`, `db:migrate`, `db:seed`, `db:reset`, `db:studio`.

## Notes

- `npm run build` reads the database (pages are pre-rendered), so Postgres must be running and migrated.
- After `npm run db:seed`, restart `npm run dev` so cached lists pick up the new sheets.
- In development, Next.js prints server-action arguments in the terminal (including form passwords). Production does not.

## Bulk worksheet generation

- **Generators:** `src/lib/generators/<section>.ts`, 14 sections. Each exports a `generator` (its combinations and how to draw one) and `generate({ ageGroup, theme, difficulty, variant })`, which returns `{ pdf, previewPng, title, slug, description, tags, skill, ageGroup, category, comboHash }`. Every PDF is checked: it opens, has 1 page, and is the right size for A4 and US Letter.
- **No duplicates:** each combination's `comboHash` is saved as `Worksheet.generationHash`, a unique column. Existing combinations are skipped.
- **Jobs:** `GenerationJob` rows are processed in batches of 20 (`src/lib/generation/runner.ts`). A batch can be run by:
  - Vercel Cron, every minute: `/api/cron/generate` (needs `CRON_SECRET`; see `vercel.json`).
  - The admin page, `/admin/generate`, while it is open.
  - The CLI: `npm run generate:bulk -- --all` (or `--sections=mazes,patterns --ages=5-6 --themes=animals --count=25 --review`).
- **Picture library:** `public/art/<theme>/<name>.svg`. Drop in a new SVG and it is used automatically. Run `npm run art:check` to add it to `public/art/manifest.json`, then fill in `license` and `source`.
  - Simple SVGs (paths and basic shapes, no transforms) can be used everywhere. Add `data-color="red"` to a shape to include it in colour-by-number.
  - Other SVGs are only used on colouring pages.
- `scripts/starter-art.py` re-creates the 108 starter pictures.
