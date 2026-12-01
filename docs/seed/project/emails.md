---
title: Emails
order: 9
---
Sent through Resend (`src/lib/email/send.ts`). Without `RESEND_API_KEY`, emails are printed to the server console instead.

| Template file | Emails |
|---|---|
| `templates.ts` | Verify email, reset password, "already registered" |
| `templates-account.ts` | Confirm new email, email-changed notice |
| `templates-billing.ts` (`billingEmails`) | Receipt, subscription started, renewal reminder, payment failed, cancelled, school invite, invoice request (to `BILLING_ADMIN_EMAIL`) |

Sender: `EMAIL_FROM`. Billing questions go to `BILLING_ADMIN_EMAIL`.
