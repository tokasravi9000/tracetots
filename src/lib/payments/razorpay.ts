import "server-only";
import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import Razorpay from "razorpay";
import { env } from "@/lib/env";
import type { BillingEvent, BillingMeta, PaymentProviderAdapter, SubStatus } from "./types";

let client: Razorpay | null = null;
const rzp = () => (client ??= new Razorpay({ key_id: env.RAZORPAY_KEY_ID ?? "rzp_test_not_configured", key_secret: env.RAZORPAY_KEY_SECRET ?? "x" }));
const toDate = (unix?: number | null) => (unix ? new Date(unix * 1000) : undefined);
const notes = (n: unknown): Partial<BillingMeta> => (n && typeof n === "object" && !Array.isArray(n) ? (n as Partial<BillingMeta>) : {});
const flat = (m: BillingMeta) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) as Record<string, string>;

const SUB_STATUS: Record<string, SubStatus> = {
  created: "INCOMPLETE",
  authenticated: "INCOMPLETE",
  active: "ACTIVE",
  pending: "PAST_DUE",
  halted: "PAST_DUE",
  paused: "PAST_DUE",
  cancelled: "CANCELED",
  completed: "EXPIRED",
  expired: "EXPIRED",
};

type RzSub = { id: string; status: string; current_end?: number | null; end_at?: number | null; notes?: unknown; paid_count?: number; customer_id?: string | null; has_scheduled_changes?: boolean };
type RzPayment = { id: string; amount: number; currency: string; order_id?: string | null; notes?: unknown; status: string; international?: boolean };

export const razorpayProvider: PaymentProviderAdapter = {
  id: "RAZORPAY",
  configured: () => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),

  /** Razorpay Checkout opens on our own page (/checkout/razorpay) with the subscription or order ID. */
  async createCheckout(req) {
    if (req.kind === "subscription") {
      const sub = await rzp().subscriptions.create({
        plan_id: req.priceId,
        total_count: req.interval === "year" ? 10 : 120,
        customer_notify: 1,
        notes: flat(req.meta),
      });
      return { url: `/checkout/razorpay?subscription=${encodeURIComponent(sub.id)}` };
    }
    const order = await rzp().orders.create({
      amount: req.amount,
      currency: req.currency,
      receipt: `pack_${req.meta.packId}_${Date.now()}`.slice(0, 40),
      notes: flat(req.meta),
    });
    return { url: `/checkout/razorpay?order=${encodeURIComponent(order.id)}` };
  },

  async ensureRecurringPrice({ name, amount, currency, interval }) {
    const plan = (await rzp().plans.create({ period: interval === "year" ? "yearly" : "monthly", interval: 1, item: { name, amount, currency } })) as { id: string };
    return plan.id;
  },

  async manageUrl() {
    return null;
  },

  async cancelAtPeriodEnd(id) {
    await rzp().subscriptions.cancel(id, true);
  },

  async verifyWebhook(rawBody, headers) {
    const signature = headers.get("x-razorpay-signature") ?? "";
    if (!env.RAZORPAY_WEBHOOK_SECRET) throw new Error("RAZORPAY_WEBHOOK_SECRET is not set");
    const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
    if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      throw new Error("Invalid Razorpay signature");
    }
    const body = JSON.parse(rawBody) as { event: string; payload: { subscription?: { entity: RzSub }; payment?: { entity: RzPayment }; refund?: { entity: { payment_id: string; amount: number } } } };
    const eventId = headers.get("x-razorpay-event-id") ?? createHash("sha256").update(rawBody).digest("hex");
    const sub = body.payload.subscription?.entity;
    const pay = body.payload.payment?.entity;
    const events: BillingEvent[] = [];
    const subUpdate = (s: RzSub, status?: SubStatus): BillingEvent => ({
      type: "subscription.updated",
      providerSubId: s.id,
      customerId: s.customer_id ?? undefined,
      status: status ?? SUB_STATUS[s.status] ?? "INCOMPLETE",
      currentPeriodEnd: toDate(s.current_end),
      cancelAtPeriodEnd: Boolean(s.has_scheduled_changes),
      meta: notes(s.notes),
    });

    switch (body.event) {
      case "subscription.authenticated":
      case "subscription.activated":
      case "subscription.resumed":
      case "subscription.updated":
        if (sub) events.push(subUpdate(sub));
        break;
      case "subscription.charged":
        if (sub) events.push(subUpdate(sub, "ACTIVE"));
        if (sub && pay) {
          events.push({
            type: "payment.succeeded",
            purpose: "subscription",
            paymentId: pay.id,
            amount: pay.amount,
            currency: pay.currency,
            providerSubId: sub.id,
            periodEnd: toDate(sub.current_end),
            renewal: (sub.paid_count ?? 1) > 1,
            billingCountry: pay.international ? "XX" : "IN",
            meta: notes(sub.notes),
          });
        }
        break;
      case "subscription.pending":
      case "subscription.halted":
        if (sub) {
          events.push(subUpdate(sub, "PAST_DUE"));
          events.push({ type: "payment.failed", paymentId: pay?.id ?? `${sub.id}:${sub.current_end}`, amount: pay?.amount ?? 0, currency: pay?.currency ?? "INR", providerSubId: sub.id, meta: notes(sub.notes) });
        }
        break;
      case "subscription.cancelled":
      case "subscription.completed":
        if (sub) events.push({ type: "subscription.canceled", providerSubId: sub.id, meta: notes(sub.notes) });
        break;
      case "payment.captured":
        // Packs are paid through orders; subscription payments arrive as subscription.charged.
        if (pay && notes(pay.notes).kind === "pack") {
          events.push({ type: "payment.succeeded", purpose: "pack", paymentId: pay.id, packRef: pay.order_id ?? pay.id, amount: pay.amount, currency: pay.currency, billingCountry: pay.international ? "XX" : "IN", meta: notes(pay.notes) });
        }
        break;
      case "payment.failed":
        if (pay && notes(pay.notes).kind === "pack") {
          events.push({ type: "payment.failed", paymentId: pay.id, amount: pay.amount, currency: pay.currency, meta: notes(pay.notes) });
        }
        break;
      case "refund.processed":
      case "refund.created": {
        const refund = body.payload.refund?.entity;
        if (refund) events.push({ type: "refund", paymentIds: [refund.payment_id], amount: refund.amount });
        break;
      }
    }
    return { eventId, type: body.event, events };
  },
};

/** Used by /checkout/razorpay to make sure a subscription/order belongs to the signed-in user. */
export async function razorpayCheckoutTarget(kind: "subscription" | "order", id: string) {
  if (kind === "subscription") {
    const s = (await rzp().subscriptions.fetch(id)) as unknown as RzSub;
    return { userId: notes(s.notes).userId, status: s.status, packId: undefined };
  }
  const o = (await rzp().orders.fetch(id)) as unknown as { notes?: unknown; status: string; amount: number; currency: string };
  return { userId: notes(o.notes).userId, status: o.status, amount: o.amount, currency: o.currency, packId: notes(o.notes).packId };
}
