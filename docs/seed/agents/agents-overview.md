---
title: Agents overview
order: 0
autoKey: agent-tools
---
## Framework

**Agents are rule-based TypeScript, not AI.** TraceTots uses free resources only, so no paid AI service is called. Each agent is a small program that decides with clear rules (scores, gaps, dates, templates) and acts only through checked tools. Admin screen: `/admin/agents`.

- **Tools** are registered with a Zod input schema, a description and a permission: `READ`, `CREATE_DRAFT` or `PUBLISH`. **Agents can never call PUBLISH tools.** Publishing is always a human action in the admin.
- Every run (`AgentRun`) and every tool call (`AgentStep`) is logged.

## Code map

| File | What it does |
|---|---|
| `src/lib/agents/definitions.ts` | Every agent: its rules (`run` function), tools, step limit, default schedule and daily run limit |
| `src/lib/agents/registry.ts` | Every tool, once. `toolsForAgent` refuses PUBLISH tools and unknown tools |
| `src/lib/agents/tools/*.ts` | Tool code (`defineTool`: name, description, permission, Zod input, `run`) |
| `src/lib/agents/run.ts` | `runAgent()`: switch / daily-limit / user-limit checks, the checked `call(tool, input)`, logging, safety filter |
| `src/lib/agents/safety.ts` | Output filter, `{CHILD_NAME}` placeholder, disclosure text for auto-drafted content |
| `src/lib/agents/cron.ts` | Cron expression matcher used by `/api/cron/agents` |
| `src/app/admin/agents` | Settings, run history, step-by-step run view, Run now |

## How a run works

1. `startRun` checks the switch (`AgentSetting.enabled`), the daily run limit (`maxRunsPerDay`) and the user's daily limit by plan. A run over the daily limit is logged as SKIPPED.
2. The agent's `run(input, call, ctx)` function runs. It can only act through `call(toolName, input)`.
3. Each call is checked (allowed for this agent, not PUBLISH, valid input), run with a 60 s timeout and logged as a step. A failed or refused call ends the run as FAILED.
4. The run stops if it hits its step limit.
5. The report goes through the safety filter; flagged text is hidden and the run is marked **Flagged**.
6. `runAgent` never throws: any error is saved on the run.

## Adding an agent

1. Write its tools in `src/lib/agents/tools/` and add them to `TOOLS` in the registry.
2. Add an `AgentDef` to `definitions.ts` with its rules in `run`.
3. Add unit tests to `src/lib/agents/*.test.ts`.
4. Update this page, the agent's own page and the [[changelog]].

## Scheduling

`/api/cron/agents` is called every 15 minutes. For each enabled agent with a schedule (5-part cron, **UTC**), it runs the agent once if a scheduled time has passed since its last CRON run.

## Testing

```bash
npm test                                         # unit tests
npm run agent:run -- --agent=self-check --force  # run one agent from the terminal
```

The **Self-check** agent exists only to prove the framework, registry and logging work.

## Limits

| Limit | Where |
|---|---|
| Max tool calls per run | `AgentDef.maxSteps` |
| Max runs per day per agent | `AgentSetting.maxRunsPerDay` (set in `/admin/agents`) |
| Per-user daily runs (Free / Premium / School) | planner and help desk |

## Safety rules (all agents)

1. The audience is adults. Agent UIs say "For parents and teachers".
2. **Never** store or log children's names, photos or personal details. Plans use `{CHILD_NAME}`, filled in only when the PDF is built.
3. Nothing an agent makes is published without human approval.
4. Agent text (reports, drafts built from templates and search data) is filtered for anything unsuitable for a kids' site.
5. Auto-drafted content shows a short note that it was drafted automatically and checked by a person.
6. A failed run never breaks the site: errors are caught and logged.

## Kill switch

Turn an agent off in `/admin/agents` (sets `AgentSetting.enabled = false`). Cron runs, "Run now" and user-facing features for that agent stop at once. Setting "Max runs per day" to 0 also stops it.
