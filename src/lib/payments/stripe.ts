import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";
import type { BillingEvent, BillingMeta, PaymentProviderAdapter, SubStatus } from "./types";

let client: Stripe | null = null;
const stripe = () => (client ??= new Stripe(env.STRIPE_SECRET_KEY ?? "sk_test_not_configured"));
const url = (path: string) => new URL(path, env.APP_URL).toString();
/** Stripe Tax (UK/EU VAT, US sales tax). Needs Stripe Tax set up in the dashboard: STRIPE_TAX=on. */
const taxOn = () => process.env.STRIPE_TAX === "on";
const toDate = (unix?: number | null) => (unix ? new Date(unix * 1000) : undefined);

const STATUS: Record<string, SubStatus> = {
  active: "ACTIVE",
  trialing: "TRIALING",
  past_due: "PAST_DUE",
  unpaid: "PAST_DUE",
  paused: "PAST_DUE",
  canceled: "CANCELED",
  incomplete: "INCOMPLETE",
  incomplete_expired: "EXPIRED",
};

const meta = (m: Record<string, string> | null | undefined): Partial<BillingMeta> => (m ?? {}) as Partial<BillingMeta>;
const flatMeta = (m: BillingMeta) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) as Record<string, string>;

/** Works with the current API (period on items, invoice.parent) and older shapes. */
type AnySub = Stripe.Subscription & { current_period_end?: number };
type AnyInvoice = Stripe.Invoice & { subscription?: string | null; subscription_details?: { metadata?: Record<string, string> } };

function subEvent(sub: AnySub): BillingEvent {
  const end = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end;
  return {
    type: "subscription.updated",
    providerSubId: sub.id,
    customerId: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    status: STATUS[sub.status] ?? "INCOMPLETE",
    currentPeriodEnd: toDate(end),
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    meta: meta(sub.metadata),
  };
}

function invoiceParts(inv: AnyInvoice) {
  const details = inv.parent?.subscription_details;
  const subRef = details?.subscription ?? inv.subscription ?? undefined;
  return {
    providerSubId: typeof subRef === "string" ? subRef : subRef?.id,
    meta: meta(details?.metadata ?? inv.subscription_details?.metadata),
    periodEnd: toDate(inv.lines?.data?.[0]?.period?.end),
  };
}

export const stripeProvider: PaymentProviderAdapter = {
  id: "STRIPE",
  configured: () => Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET),

  async createCheckout(req) {
    const common = {
      client_reference_id: req.meta.userId,
      metadata: flatMeta(req.meta),
      ...(req.customerId ? { customer: req.customerId } : { customer_email: req.email }),
      success_url: url(`/checkout/success?provider=stripe&kind=${req.kind}${req.meta.packId ? `&pack=${req.meta.packId}` : ""}&session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: url(`/checkout/cancel?kind=${req.kind}`),
      // The billing country confirms the currency (see checkCheckoutCurrency) and drives tax.
      billing_address_collection: "required" as const,
      ...(taxOn() ? { automatic_tax: { enabled: true }, ...(req.customerId ? { customer_update: { address: "auto" as const, name: "auto" as const } } : {}) } : {}),
      locale: "en" as const,
    };
    const session =
      req.kind === "subscription"
        ? await stripe().checkout.sessions.create({
            ...common,
            mode: "subscription",
            line_items: [{ price: req.priceId, quantity: 1 }],
            subscription_data: { metadata: flatMeta(req.meta) },
            allow_promotion_codes: true,
            ...(req.meta.plan === "SCHOOL" ? { tax_id_collection: { enabled: true } } : {}),
          })
        : await stripe().checkout.sessions.create({
            ...common,
            mode: "payment",
            line_items: [
              { quantity: 1, price_data: { currency: req.currency.toLowerCase(), unit_amount: req.amount, product_data: { name: req.title }, tax_behavior: req.taxInclusive ? "inclusive" : "exclusive" } },
            ],
            payment_intent_data: { metadata: flatMeta(req.meta) },
            invoice_creation: { enabled: true },
          });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url };
  },

  async ensureRecurringPrice({ item, name, amount, currency, interval, taxInclusive }) {
    const lookup = `tt_${item}_${currency}_${amount}`.toLowerCase();
    const found = await stripe().prices.list({ lookup_keys: [lookup], limit: 1 });
    if (found.data[0]) return found.data[0].id;
    const product = `tt_${item}`;
    try {
      await stripe().products.retrieve(product);
    } catch {
      await stripe().products.create({ id: product, name });
    }
    const price = await stripe().prices.create({
      product,
      currency: currency.toLowerCase(),
      unit_amount: amount,
      recurring: { interval },
      lookup_key: lookup,
      tax_behavior: taxInclusive ? "inclusive" : "exclusive",
    });
    return price.id;
  },

  async manageUrl(customerId) {
    const portal = await stripe().billingPortal.sessions.create({ customer: customerId, return_url: url("/account/billing") });
    return portal.url;
  },

  async cancelAtPeriodEnd(id) {
    await stripe().subscriptions.update(id, { cancel_at_period_end: true });
  },

  async verifyWebhook(rawBody, headers) {
    const signature = headers.get("stripe-signature");
    if (!signature || !env.STRIPE_WEBHOOK_SECRET) throw new Error("Missing Stripe signature");
    const event = await stripe().webhooks.constructEventAsync(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    const events: BillingEvent[] = [];
    const obj = event.data.object as unknown;

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = obj as Stripe.Checkout.Session;
        if (s.mode === "payment" && s.payment_status === "paid") {
          events.push({
            type: "payment.succeeded",
            purpose: "pack",
            paymentId: (typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id) ?? s.id,
            packRef: s.id,
            amount: s.amount_total ?? 0,
            currency: (s.currency ?? "eur").toUpperCase(),
            billingCountry: s.customer_details?.address?.country ?? undefined,
            meta: meta(s.metadata),
          });
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
        events.push(subEvent(obj as AnySub));
        break;
      case "customer.subscription.deleted": {
        const sub = obj as AnySub;
        events.push({ type: "subscription.canceled", providerSubId: sub.id, meta: meta(sub.metadata) });
        break;
      }
      case "invoice.paid": {
        const inv = obj as AnyInvoice;
        const parts = invoiceParts(inv);
        if (parts.providerSubId) {
          events.push({
            type: "payment.succeeded",
            purpose: "subscription",
            paymentId: inv.id!,
            amount: inv.amount_paid,
            currency: inv.currency.toUpperCase(),
            providerSubId: parts.providerSubId,
            periodEnd: parts.periodEnd,
            renewal: inv.billing_reason === "subscription_cycle",
            invoiceUrl: inv.hosted_invoice_url ?? undefined,
            billingCountry: inv.customer_address?.country ?? undefined,
            meta: parts.meta,
          });
        }
        break;
      }
      case "invoice.payment_failed": {
        const inv = obj as AnyInvoice;
        const parts = invoiceParts(inv);
        events.push({ type: "payment.failed", paymentId: inv.id!, amount: inv.amount_due, currency: inv.currency.toUpperCase(), providerSubId: parts.providerSubId, meta: parts.meta });
        break;
      }
      case "charge.refunded": {
        const ch = obj as Stripe.Charge & { invoice?: string | null };
        const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent?.id;
        events.push({ type: "refund", paymentIds: [pi, ch.invoice ?? undefined, ch.id].filter((v): v is string => Boolean(v)), amount: ch.amount_refunded });
        break;
      }
    }
    return { eventId: event.id, type: event.type, events };
  },
};
