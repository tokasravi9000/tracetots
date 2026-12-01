---
title: Help-desk agent
order: 6
agentKey: helpdesk
---
## Purpose

A small chat widget that answers questions about the site, finds sheets and explains the user's own downloads and plan.

## Trigger / schedule

A visitor or signed-in user sends a chat message.

## Rules (how it decides)

No AI. Matches the question against the FAQ and worksheet search with keyword rules, shows the user's own downloads or plan when asked, and offers a support ticket when nothing matches.

## Tools

| Tool | Permission |
|---|---|
| searchWorksheets | READ |
| getFaq | READ |
| getMyDownloads (current user only) | READ |
| getMySubscription (current user only) | READ |
| createSupportTicket | CREATE_DRAFT |

## Inputs & outputs

**In:** the chat message. **Out:** a short, friendly answer, or a support ticket for a human.

## Limits & budget

Rate-limited per IP and per user.

## Safety rules

- Cannot change plans, refund or delete anything. Stays on topic.
- Follows every rule in [[agents-overview]].

## How to test

Open any page, use the chat widget.

## Known issues

- None yet.

## Change history

- 2026-11-18: Changed to rule-based (no AI service) so the site uses free resources only.
- 2026-11-18: Page created (planned in phase 8).
