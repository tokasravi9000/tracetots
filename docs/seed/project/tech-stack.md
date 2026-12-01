---
title: Tech stack & architecture
order: 1
---
## Stack

- **Next.js 16** (App Router, `cacheComponents`, Turbopack). `src/proxy.ts` replaces middleware and does fast, optimistic redirects for `/account` and `/admin`.
- **React 19.3**, Tailwind CSS 4.
- **Prisma 7** with the `@prisma/adapter-pg` driver adapter; the client is generated into `src/generated/prisma`.
- **Auth.js v5** (`next-auth` beta) with JWT sessions.
- **pdf-lib** + fontkit for PDFs; **resvg** for PNG previews.
- **Resend** for email. **Stripe** (EUR) and **Razorpay** (INR) for payments.
- Agents (`src/lib/agents`) are rule-based TypeScript; no paid AI service.
- Storage: local disk in development, S3-compatible in production (`src/lib/storage`).

## Folder map

| Folder | What lives there |
|---|---|
| `src/app` | Routes (pages, API route handlers) |
| `src/components` | UI components, grouped by area |
| `src/lib` | All server logic: `auth`, `billing`, `payments`, `generators`, `generation`, `sheets`, `art`, `storage`, `email`, `docs`, `agents`… |
| `src/config` | Static configuration (`pricing.ts`) |
| `prisma` | Schema, migrations, seeds |
| `scripts` | CLI scripts run with `tsx --conditions=react-server` |
| `public/art` | The SVG picture library |
| `docs/seed` | Seed sources for these admin docs |

## Next 16 gotchas we hit

- With `cacheComponents`, anything that reads the request (cookies, `auth()`) must be inside `<Suspense>`. Call `await connection()` before `auth()`.
- Cached reads use `"use cache"` + `cacheLife` + `cacheTag`. Invalidate with `updateTag` in server actions and `revalidateTag(tag, "max")` in route handlers.
- Use the generated `PageProps<"/route">` types (`npx next typegen`).
- After a Prisma schema change, **restart the dev server** (the old client stays on `globalThis`).
