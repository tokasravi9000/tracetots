/**
 * Sends correctly signed, realistic webhooks to your local server, so you can test
 * the whole "payment → access" path without real payments.
 *
 *   npm run billing:simulate -- --provider=stripe   --user=user@tracetots.local --scenario=subscribe --plan=PREMIUM --interval=month
 *   npm run billing:simulate -- --provider=razorpay --user=user@tracetots.local --scenario=pack --pack=numbers-1-to-50
 *
 *   --currency=GBP|USD|EUR (Stripe), --country=US to simulate a billing country that doesn't match
 * Scenarios: subscribe | renew | fail | cancel | pack | refund-pack     Extra: --replay (send the same event ID twice)
 * Uses STRIPE_WEBHOOK_SECRET / RAZORPAY_WEBHOOK_SECRET from .env and posts to APP_URL.
 */
import "dotenv/config";
import { createHmac, randomBytes } from "node:crypto";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { DEFAULT_PRICES, PACK_TIER_ITEM, PLAN_ITEM, type PriceItem } from "@/config/prices";
import { REGION_FOR_CURRENCY, type Currency } from "@/config/regions";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k!, v ?? "true"]; }));
const APP = process.env.APP_URL ?? "http://localhost:3000";
const now = Math.floor(Date.now() / 1000);
const DAY = 86400;

async function post(provider: "stripe" | "razorpay", body: object, eventId: string) {
  const raw = JSON.stringify(body);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (provider === "stripe") {
    headers["stripe-signature"] = await new Stripe("sk_test_simulate").webhooks.generateTestHeaderStringAsync({ payload: raw, secret: process.env.STRIPE_WEBHOOK_SECRET! });
  } else {
    headers["x-razorpay-signature"] = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest("hex");
    headers["x-razorpay-event-id"] = eventId;
  }
  const res = await fetch(`${APP}/api/webhooks/${provider}`, { method: "POST", headers, body: raw });
  console.log(`  → ${provider} ${(body as { type?: string; event?: string }).type ?? (body as { event?: string }).event}: ${res.status} ${await res.text()}`);
  if (args.replay) {
    const again = await fetch(`${APP}/api/webhooks/${provider}`, { method: "POST", headers, body: raw });
    console.log(`  → replay: ${again.status} ${await again.text()}`);
  }
}

async function main() {
  const provider = (args.provider ?? "stripe") as "stripe" | "razorpay";
  const user = await db.user.findUnique({ where: { email: String(args.user ?? "user@tracetots.local") } });
  if (!user) throw new Error("Unknown --user (use an existing account email)");
  const plan = (args.plan ?? "PREMIUM") as "PREMIUM" | "SCHOOL";
  const interval = (args.interval ?? (plan === "SCHOOL" ? "year" : "month")) as "month" | "year";
  // --currency=GBP|USD|EUR (Stripe) or INR (Razorpay). --country=XX simulates the billing country.
  const currency = (provider === "stripe" ? (args.currency ?? "EUR") : "INR") as Currency;
  const region = REGION_FOR_CURRENCY[currency];
  const country = args.country ?? { uk: "GB", us: "US", eu: "DE", in: "IN" }[region];
  const planItem = (PLAN_ITEM[plan as "PREMIUM"] as Record<string, PriceItem>)[interval]!;
  const price = DEFAULT_PRICES[planItem][region];
  const packPrice = (tier: string) => DEFAULT_PRICES[PACK_TIER_ITEM[tier] ?? "pack_small"][region];
  const school = plan === "SCHOOL" ? await db.schoolMember.findFirst({ where: { userId: user.id, role: "OWNER" }, select: { schoolId: true } }) : null;
  const meta = { kind: "subscription", userId: user.id, plan, interval, currency, ...(school ? { schoolId: school.schoolId } : {}) };
  const subId = `sub_sim_${provider}_${user.id.slice(-8)}_${plan.toLowerCase()}`;
  const custId = `cus_sim_${user.id.slice(-8)}`;
  const length = interval === "year" ? 365 : 30;
  const periodEnd = now + (args.scenario === "renew" ? length * 2 : length) * DAY;
  const evt = () => (args.event as string) ?? `evt_sim_${randomBytes(6).toString("hex")}`;
  const scenario = String(args.scenario ?? "subscribe");
  console.log(`Simulating ${provider} "${scenario}" for ${user.email}`);

  if (provider === "stripe") {
    const sub = (status: string) => ({ id: subId, object: "subscription", customer: custId, status, cancel_at_period_end: false, cancel_at: null, metadata: meta, items: { object: "list", data: [{ id: "si_sim", current_period_end: periodEnd, current_period_start: now }] } });
    const invoice = (reason: string, id: string) => ({ id, object: "invoice", currency: currency.toLowerCase(), customer_address: { country }, amount_paid: price, amount_due: price, billing_reason: reason, hosted_invoice_url: null, parent: { type: "subscription_details", subscription_details: { subscription: subId, metadata: meta } }, lines: { object: "list", data: [{ period: { start: now, end: periodEnd } }] } });
    const event = (type: string, object: object) => ({ id: evt(), object: "event", type, created: now, data: { object } });
    if (scenario === "subscribe") {
      await post("stripe", event("customer.subscription.created", sub("active")), "");
      await post("stripe", event("invoice.paid", invoice("subscription_create", `in_sim_${randomBytes(4).toString("hex")}`)), "");
    } else if (scenario === "renew") await post("stripe", event("invoice.paid", invoice("subscription_cycle", `in_sim_${randomBytes(4).toString("hex")}`)), "");
    else if (scenario === "fail") await post("stripe", event("invoice.payment_failed", invoice("subscription_cycle", `in_sim_fail_${randomBytes(4).toString("hex")}`)), "");
    else if (scenario === "cancel") await post("stripe", event("customer.subscription.deleted", sub("canceled")), "");
    else if (scenario === "pack" || scenario === "refund-pack") {
      const pack = await db.pack.findUniqueOrThrow({ where: { slug: String(args.pack ?? "summer-holiday-pack") } });
      const pi = `pi_sim_${user.id.slice(-8)}_${pack.id.slice(-6)}`;
      if (scenario === "pack") {
        await post("stripe", event("checkout.session.completed", { id: `cs_sim_${user.id.slice(-8)}_${pack.id.slice(-6)}`, object: "checkout.session", mode: "payment", payment_status: "paid", payment_intent: pi, amount_total: packPrice(pack.priceTier), currency: currency.toLowerCase(), customer_details: { address: { country } }, metadata: { kind: "pack", userId: user.id, packId: pack.id, currency } }), "");
      } else {
        await post("stripe", event("charge.refunded", { id: `ch_sim_${pi}`, object: "charge", payment_intent: pi, amount_refunded: packPrice(pack.priceTier) }), "");
      }
    }
  } else {
    const entity = (status: string, paid: number) => ({ id: subId, entity: "subscription", status, current_end: periodEnd, paid_count: paid, customer_id: custId, notes: meta });
    const payment = (id: string) => ({ id, entity: "payment", amount: price, currency: "INR", status: "captured", notes: {} });
    const body = (event: string, payload: object) => ({ entity: "event", event, payload, created_at: now });
    if (scenario === "subscribe") {
      await post("razorpay", body("subscription.activated", { subscription: { entity: entity("active", 0) } }), evt());
      await post("razorpay", body("subscription.charged", { subscription: { entity: entity("active", 1) }, payment: { entity: payment(`pay_sim_${randomBytes(4).toString("hex")}`) } }), evt());
    } else if (scenario === "renew") await post("razorpay", body("subscription.charged", { subscription: { entity: entity("active", 2) }, payment: { entity: payment(`pay_sim_${randomBytes(4).toString("hex")}`) } }), evt());
    else if (scenario === "fail") await post("razorpay", body("subscription.pending", { subscription: { entity: entity("pending", 1) } }), evt());
    else if (scenario === "cancel") await post("razorpay", body("subscription.cancelled", { subscription: { entity: entity("cancelled", 1) } }), evt());
    else if (scenario === "pack" || scenario === "refund-pack") {
      const pack = await db.pack.findUniqueOrThrow({ where: { slug: String(args.pack ?? "summer-holiday-pack") } });
      const payId = `pay_sim_${user.id.slice(-8)}_${pack.id.slice(-6)}`;
      if (scenario === "pack") {
        await post("razorpay", body("payment.captured", { payment: { entity: { id: payId, entity: "payment", amount: packPrice(pack.priceTier), currency: "INR", status: "captured", order_id: `order_sim_${payId}`, notes: { kind: "pack", userId: user.id, packId: pack.id, currency: "INR" } } } }), evt());
      } else {
        await post("razorpay", body("refund.processed", { refund: { entity: { id: `rfnd_${payId}`, payment_id: payId, amount: packPrice(pack.priceTier) } } }), evt());
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
