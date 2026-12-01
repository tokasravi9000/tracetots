---
title: Authentication & roles
order: 4
---
## Sign-in

- Email + password (argon2 via `@node-rs/argon2`) and Google (`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`).
- Sessions are **JWT**, 30 days. Each user has a `sessionVersion`; bumping it (password change, "sign out everywhere", account changes) invalidates every old token. The check is in `src/lib/auth/dal.ts`.
- Email verification, password reset and email change use single-use `AuthToken` rows (`src/lib/auth/tokens.ts`).
- Users must confirm they are an adult (`adultConfirmedAt`).

## Roles

| Role | Can do |
|---|---|
| `PARENT` | Browse, download, sheet makers, child profiles, saved sheets |
| `TEACHER` | The same, plus school features when they are a School member |
| `ADMIN` | Everything, plus `/admin/*` (sheets, generation, billing, packs, supplies, docs, agents) |

Plan access (Free / Premium / School) is separate from role: see [[payments-plans]]. The single access check is `getEntitlements(userId)`.

## Seed accounts

`npm run db:seed` creates admin, demo (teacher) and test (parent) users from `SEED_*` in `.env`. Passwords live only in `.env`.
