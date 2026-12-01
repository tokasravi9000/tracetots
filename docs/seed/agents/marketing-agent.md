---
title: Marketing agent
order: 5
agentKey: marketing
---
## Purpose

Drafts weekly social posts and a blog post about new and popular sheets and upcoming events.

## Trigger / schedule

Weekly cron plus "Run now".

## Rules (how it decides)

No AI. Fills fixed, reviewed templates with real data (new sheets, top downloads, upcoming events, top search keywords). Blog drafts are outlines built from templates for a person to finish.

## Tools

| Tool | Permission |
|---|---|
| getNewSheets | READ |
| getTopDownloads | READ |
| getUpcomingEvents | READ |
| saveDraftPost | CREATE_DRAFT |

## Inputs & outputs

**Out (drafts only):** 10 Pinterest pins, 5 Instagram captions, 1 blog post (800–1200 words). Edited, approved and copied in `/admin/marketing`.

## Limits & budget

One run per week by default; max runs per day in `/admin/agents`.

## Safety rules

- Blog posts go live only after an admin approves them.
- Follows every rule in [[agents-overview]].

## How to test

```bash
npm run agent:run -- --agent=marketing
```

## Known issues

- None yet.

## Change history

- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 7).
