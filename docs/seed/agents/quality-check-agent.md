---
title: Quality-check agent
order: 2
agentKey: quality
---
## Purpose

Looks at each newly generated sheet (preview PNG + metadata) and gives a verdict **PASS / FIX / REJECT** with a reason.

## Built so far (2026-11-19)

The first part is live as agent `quality` ("Quality check" in `/admin/agents`): it calls **checkSkillSheets** (READ), which rebuilds every published cutting/craft sheet from its saved parameters and checks A4 and US Letter: cut lines at least 2 mm thick, at least 15 mm from the page edge, and the scissor safety note present. It lists failures and never changes or unpublishes anything. Default schedule Mondays 06:00 UTC, 4 runs a day max. The same rules run when a sheet is generated (the section `check` hook), so a failing sheet is never saved.

## Trigger / schedule

After every generation job finishes (planned). Skill sheet check: weekly cron + "Run now".

## Rules (how it decides)

No AI (no image analysis). Automated checks on each new sheet: files exist for A4 and Letter, the preview image has the right size, the title fits the line, the page count is right, letters and numbers in the title match the generator input, no words from the safety filter, difficulty matches the age group. Verdict PASS / FIX / REJECT plus the reason.

## Tools

| Tool | Permission |
|---|---|
| checkSkillSheets | READ (built) |
| saveVerdict | CREATE_DRAFT (planned) |

## Inputs & outputs

**In:** files, preview size, title, section, age group, generator input. **Out:** verdict + reason on the worksheet; shown in the review queue with a "PASS only" filter and "Approve all PASS".

## Limits & budget

Checks: count, letters/numbers correct, picture clear and child-friendly, nothing scary, no cut-off text, difficulty fits the age.

## Safety rules

- The verdict is advice only; a human still approves.
- Follows every rule in [[agents-overview]].

## How to test

```bash
npm run agent:run -- --agent=quality --force
```

## Known issues

- None yet.
- Hindi (planned with this agent): check the shaping fingerprint and data review flags, picture matches the word; anything doubtful → FIX, never PASS.

## Change history

- 2026-11-19: Added `checkDrawings`: each step adds new lines, the last panel is the full drawing, lines thick enough, nothing cut off (A4 and Letter steps sheets), instructions match the steps.

- 2026-11-19: First version built: skill sheet safety check (`checkSkillSheets`) for the new fine-motor sections.
- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 4).
