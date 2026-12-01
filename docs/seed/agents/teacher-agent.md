---
title: Teacher/school agent
order: 4
agentKey: teacher
---
## Purpose

Builds a weekly class pack around a theme for a School-plan teacher, plus a teacher overview.

## Trigger / schedule

A teacher submits `/school/planner` (School plan only).

## Rules (how it decides)

No AI. Same rules as the parent planner, applied to a class theme and skills, plus class name sheets made by our own code from the CSV.

## Tools

| Tool | Permission |
|---|---|
| (all planner tools) | READ / CREATE_DRAFT |
| createClassNameSheets | CREATE_DRAFT |
| buildClassPack | CREATE_DRAFT |

## Inputs & outputs

**In:** class age group, theme, days, skills, optional CSV of names. **Out:** weekly class pack (one PDF per day or per child) and a teacher overview.

## Limits & budget

Per-user daily limit (School).

## Safety rules

- The CSV of names is used only to build the PDF and is never stored or logged.
- Follows every rule in [[agents-overview]].

## How to test

Sign in as the demo teacher with an active School plan, open `/school/planner`.

## Known issues

- None yet.
- Hindi (planned with this agent): "Hindi" as a subject and mixed English + Hindi class packs.

## Change history

- 2026-11-19: Planned: understands requests like "add cutting practice" and adds sheets from the scissor-cutting section at the class age (levels A–C for Nursery, A–F for LKG/Reception, D–G for UKG/Year 1).

- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 6).
