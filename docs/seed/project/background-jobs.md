---
title: Background jobs & cron
order: 7
---
## Cron (vercel.json)

| Path | Schedule | What it does |
|---|---|---|
| `/api/cron/generate` | every minute | Processes the next batch of the oldest unfinished generation job |
| `/api/cron/billing` | 06:00 daily | Renewal reminders; expires manual grants |
| `/api/cron/agents` | every 15 minutes | Runs enabled agents whose schedule is due (see [[agents-overview]]) |

All cron routes require `Authorization: Bearer $CRON_SECRET` and return 401 without it.

Test locally:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/generate
```

## Job locking

`claimJob` takes a 2-minute lock with `FOR UPDATE SKIP LOCKED`, so two cron calls never process the same batch. One bad sheet is logged and skipped; it never fails the whole job.
