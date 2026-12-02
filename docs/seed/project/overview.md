---
title: Overview
order: 0
---
## What TraceTots is

Printable worksheets for children aged **3–6**, made for **parents and teachers** (accounts are adults only). It works worldwide: English, A4 and US Letter, browsing by age first with local grade names (Nursery / LKG / UKG, Pre-K / K, Reception…).

## Main parts

| Area | Where | Docs |
|---|---|---|
| Public library | `/worksheets`, `/age/*`, `/worksheet/[slug]` | [[pages-routes]] |
| Sheet makers (name tracing, counting, blank handwriting paper) | `/make/*` | [[worksheets-generators]] |
| Accounts | `/account/*` | [[authentication-roles]] |
| Plans and payments | `/pricing`, `/packs`, `/school` | [[payments-plans]] |
| Admin | `/admin/*` | this area |
| AI agents | `/admin/agents` | [[agents-overview]] |

## House rules

- No third-party ad trackers. GDPR-friendly: cookie notice, privacy page, delete-my-account.
- A child's name typed into a sheet maker is **never stored**.
- Server logic lives in `src/lib`; components stay small.
- After any feature change: update the matching docs page and add a [[changelog]] entry (see `CLAUDE.md`).
