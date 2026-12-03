---
title: Authentication & roles
order: 4
---
## Sign-in

- Email + password (argon2 via `@node-rs/argon2`) and Google (`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`).
- Sessions are **JWT**, 30 days. Each user has a `sessionVersion`; bumping it (password change, "sign out everywhere", account changes) invalidates every old token. The check is in `src/lib/auth/dal.ts`.
- Email verification, password reset and email change use single-use `AuthToken` rows (`src/lib/auth/tokens.ts`).
- Users must confirm they are an adult (`adultConfirmedAt`).
- `lastLoginAt` is set on every sign-in (for the Users report, see [[admin-reports]]).

## Roles

| Role | Can do |
|---|---|
| `PARENT` | Browse, download, sheet makers, child profiles, saved sheets |
| `TEACHER` | The same, plus school features when they are a School member |
| `ADMIN` | Everything, plus `/admin/*` (sheets, generation, reports, billing, packs, supplies, docs, agents) |

**Admin checks, three layers:** `src/proxy.ts` sends signed-out visitors to login and non-admins to the home page (fast, JWT only); the admin layout calls `requireAdmin()` for the whole `/admin` area (404 for non-admins); and every admin page, server action and `/api/admin/*` route checks the role itself, because a layout doesn't run for API routes or actions. Make someone an admin with SQL: `UPDATE "User" SET role = 'ADMIN' WHERE email = '…';` then they sign out and in again (the role is kept in the session token).

Plan access (Free / Premium / School) is separate from role: see [[payments-plans]]. The single access check is `getEntitlements(userId)`.

## Seed accounts

`npm run db:seed` creates admin, demo (teacher) and test (parent) users from `SEED_*` in `.env`. Passwords live only in `.env`.
