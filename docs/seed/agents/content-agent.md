---
title: Content agent
order: 1
agentKey: content
---
## Purpose

Finds gaps in the worksheet library and queues **draft** sheets to fill them, favouring searches with few results and upcoming festivals and seasons (India and Europe).

## Built so far (2026-11-19)

Agent `content` ("Content" in `/admin/agents`), Mondays 04:00 UTC: reads `getDrawingCoverage` (drawings per theme, festivals in the next two months per region from `src/config/drawing-ideas.ts`, ideas not made or suggested yet) and creates up to 5 DRAFT tasks with `createDrawingTask`: first ideas for upcoming festivals, then for the theme with the fewest drawings. It never creates drawings or sheets; an admin draws the SVG, uploads and reviews it. Site searches will be added when Insights is built.

## Trigger / schedule

Cron, daily at 04:00 UTC (`/api/cron/agents`), plus "Run now" in `/admin/agents`.

## Rules (how it decides)

No AI. Scores gaps (sections and age groups with few sheets, zero-result site searches, upcoming festivals and seasons from `src/config/events.ts`) and queues the top-scoring combinations as draft generation jobs.

## Tools

| Tool | Permission |
|---|---|
| getDrawingCoverage | READ (built) |
| createDrawingTask | CREATE_DRAFT (built) |
| getLibraryStats | READ |
| getTopSearches | READ |
| getTopDownloads | READ |
| getUpcomingEvents | READ |
| startGenerationJob (always publish=false) | CREATE_DRAFT |
| writeSheetMeta | CREATE_DRAFT |

## Inputs & outputs

**In:** library stats, searches, downloads, events. **Out:** generation jobs of draft sheets (status PENDING_REVIEW) and a plan summary saved on the run.

## Limits & budget

At most 60 drafts per day. Max runs per day set in `/admin/agents`.

## Safety rules

- Sheets are always created unpublished; an admin approves them in the review queue.
- Follows every rule in [[agents-overview]].

## How to test

```bash
npm run agent:run -- --agent=content
```

## Known issues

- None yet.
- Hindi (planned with this agent): plan Hindi drafts, prioritise Hindi gaps and Diwali, Holi, Raksha Bandhan and Independence Day themes for Indian visitors.

## Change history

- 2026-11-19: First version built (rule-based): suggests new How to Draw subjects from upcoming festivals/seasons and the thinnest theme as DRAFT tasks (`getDrawingCoverage` READ, `createDrawingTask` CREATE_DRAFT). Never invents a drawing; tasks show in Admin → Drawings.

- 2026-11-19: Planned: can also plan the 10 fine-motor skill sections (scissor cutting, cut and paste, dot marker, playdough, lacing, folding, puzzles, sequencing, life skills) using `SKILL_SECTIONS` and the age path in [[skill-sections]].

- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 3).
