---
title: Deployment & runbooks
order: 12
---
## Deploy

TODO: confirm the hosting set-up. The code expects Vercel (cron in `vercel.json`). Location-based prices work on Vercel, Cloudflare, CloudFront and App Engine out of the box; behind your own proxy, add an `x-country-code` header (see [[regions-pricing]]).

1. Set every variable from [[environment-variables]] in the host.
2. `npm run build` (runs `prisma generate`).
3. `npx prisma migrate deploy` against the production database.
4. First deploy only: `npm run db:seed` and `npm run docs:seed`.

## Restore the database

TODO: depends on the database host. Restore the latest backup into a new database, point `DATABASE_URL` at it, then run `npx prisma migrate deploy`.

## Rotate keys

| Key | Steps |
|---|---|
| `AUTH_SECRET` | Change it and redeploy. Everyone is signed out. |
| `FILE_SIGNING_SECRET` | Change it and redeploy. Old download links stop working (they are short-lived anyway). |
| `CRON_SECRET` | Change it in the host; Vercel cron uses the new value automatically. |
| Stripe / Razorpay keys | Roll in the provider dashboard, update env, redeploy. Webhook secrets change if you recreate the endpoint. |
