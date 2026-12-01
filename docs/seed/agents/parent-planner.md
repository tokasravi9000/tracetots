---
title: Parent learning planner
order: 3
agentKey: planner
---
## Purpose

Builds a personal weekly learning plan for a parent from existing or generatable sheets, as a plan page and one printable PDF.

## Trigger / schedule

A parent submits the form at `/planner`. Premium: unlimited (daily limit); Free: 1 plan per month.

## Rules (how it decides)

No AI. Picks sheets for each day from the form answers: the age group, skills to practise first (struggles), then known skills for confidence, interests as themes, and minutes per day to set the number of sheets.

## Tools

| Tool | Permission |
|---|---|
| searchWorksheets | READ |
| getWorksheetDetails | READ |
| createNameTracingSheet | CREATE_DRAFT |
| createCountingSheet | CREATE_DRAFT |
| buildPlanPack | CREATE_DRAFT |
| saveLearningPlan | CREATE_DRAFT |

## Inputs & outputs

**In:** age group, what the child knows, struggles, days/week, minutes/day, interests. **Out:** plan saved under `/account/plans`, PDF with a day-by-day cover. Revisions: "make it easier", "swap day 3", "add more counting".

## Limits & budget

Per-user daily limit by plan.

## Safety rules

- The child's name is **never** stored: `{CHILD_NAME}` is filled in by our code only when the PDF is built.
- Only existing or generatable sheets can be used.
- Follows every rule in [[agents-overview]].

## How to test

Sign in as the test parent, open `/planner`.

## Known issues

- None yet.
- Hindi (planned with this agent): "Hindi" as a subject and mixed English + Hindi plans.

## Change history

- 2026-11-19: Planned: can add "drawing practice" days using reviewed How to Draw drawings at the child's level.

- 2026-11-19: Planned: weekly plans can include fine-motor days (cutting, playdough, dot markers) from [[skill-sections]] and suggest a [[workbooks]] book.

- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 5).
