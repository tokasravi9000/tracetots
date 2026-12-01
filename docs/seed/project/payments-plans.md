---
title: Payments & plans
order: 8
---
> Prices are regional (GBP, USD, EUR, INR). See [[regions-pricing]] for the price table, checkout currency rules and tax.

## Plans

| Plan | What it gives |
|---|---|
| Free | All free sheets, 3 maker sheets a month, 1 child profile, supply links shown |
| Premium | Premium sheets, unlimited makers, 4 child profiles, weekly picks, no supply links |
| School | Premium for up to 30 teachers, class name sheets, school footer on sheets, invoices |
| Packs | One-off purchase of a bundle (one merged PDF). Tiers: small, medium, workbook, large (Big bundle) |
| Workbooks | A pack with one multi-page workbook PDF (see [[workbooks]]) |

Prices and limits: `src/config/pricing.ts`. The single access check: `getEntitlements(userId)` in `src/lib/billing/entitlements.ts`.

## Providers

- **Stripe** for EUR, **Razorpay** for INR (`PROVIDER_FOR` in pricing). Currency comes from the visitor's region (location on the first visit, or the region switcher); anywhere outside the UK, EU and India pays in USD. See [[regions-pricing]].
- Webhooks: `/api/webhooks/stripe`, `/api/webhooks/razorpay`. They are idempotent through `WebhookEvent (provider, eventId)`.
- Fulfilment: `src/lib/payments/fulfil.ts`.

## Testing without real keys

```bash
npm run billing:simulate -- --help
```

This sends signed fake webhooks for both providers (subscribe, renew, fail, cancel, pack purchase, refund).
