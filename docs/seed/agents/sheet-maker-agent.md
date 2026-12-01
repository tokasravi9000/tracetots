---
title: Weekly sheet maker
order: 7
agentKey: sheet-maker
---
## Purpose

Keeps the library growing: every week it queues **up to 50 new sheets in every section**.

## Trigger / schedule

Cron `0 2 * * 1` (Mondays 02:00 UTC) through `/api/cron/agents`, plus "Run now" in `/admin/agents`. Switched on on 2026-11-19.

## Rules (how it decides)

- Calls `queueNewSheets` once with 50 per section.
- Only combinations that don't exist yet (each sheet's input hash is unique), so it never makes duplicates.
- Skips the week if a generation job is still running.
- The job is generated in batches by `/api/cron/generate` (every minute).
- **The sheets go to the review queue. The agent never publishes**: approve them in Admin → Review queue.
- Sections where every combination is already made are listed as "nothing new left". They need more variety (new themes, words, pictures, drawings or levels) before they can grow.

## Tools

| Tool | Permission |
|---|---|
| queueNewSheets | CREATE_DRAFT |

## Inputs & outputs

**In:** nothing. **Out:** a generation job, and a summary of how many sheets each section got.

## Limits & budget

At most 2 runs a day. 50 per section is a maximum. No paid services.

## Safety rules

- Never publishes; Hindi sheets from unreviewed lists and How to Draw sheets from unreviewed drawings stay unpublishable anyway.
- Follows every rule in [[agents-overview]].

## How to test

```bash
npm run agent:run -- --agent=sheet-maker --force
```

## Known issues

- On 2026-11-19 only 9 of 35 sections still had new combinations (numbers, counting, mazes, dot-to-dot, matching, patterns, adding and taking away, colouring pages, colour by number). The rest are complete.

## Change history

- 2026-11-19: Created and switched on. First run queued 427 sheets (all generated, waiting in the review queue).
