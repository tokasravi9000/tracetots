import "server-only";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { billingEmails } from "@/lib/email/templates-billing";
import { findPlan, planName } from "@/lib/billing/plans";
import type { Currency, Interval } from "@/config/pricing";
import type { PaymentProvider } from "@/generated/prisma/enums";
import type { BillingEvent, BillingMeta } from "./types";
import { REGION_FOR_CURRENCY } from "@/config/regions";
import { regionFromCountry } from "@/lib/region";

/** Billing country vs paid currency (GB↔GBP, US↔USD, EU↔EUR, IN↔INR; others pay USD). */
function countryCheck(country: string | undefined, currency: string) {
  if (!country) return {};
  const expected = REGION_FOR_CURRENCY[currency.toUpperCase() as keyof typeof REGION_FOR_CURRENCY];
  const mismatch = Boolean(expected) && regionFromCountry(country) !== expected;
  if (mismatch) console.warn(`Billing country ${country} does not match ${currency}: flagged for review`);
  return { billingCountry: country.slice(0, 2).toUpperCase(), countryMismatch: mismatch };
}

/**
 * Applies verified webhook events to the database. This is the ONLY code that
 * turns money into access. Every step is idempotent (unique provider IDs).
 */

const ACTIVE = new Set(["ACTIVE", "TRIALING"]);

async function userEmail(userId?: string | null) {
  if (!userId) return null;
  return (await db.user.findUnique({ where: { id: userId }, select: { email: true } }))?.email ?? null;
}

async function safeSend(email: Parameters<typeof sendEmail>[0] | null) {
  if (!email) return;
  try {
    await sendEmail(email);
  } catch (e) {
    console.error("Billing email failed (event still processed):", e);
  }
}

/** Finds or creates our Subscription for a provider subscription ID, using the metadata from checkout. */
async function ensureSubscription(provider: PaymentProvider, providerSubId: string, meta: Partial<BillingMeta>, customerId?: string) {
  const existing = await db.subscription.findUnique({ where: { providerId: providerSubId }, include: { plan: true } });
  if (existing) return existing;
  if (!meta.userId || !meta.plan || !meta.interval || !meta.currency) {
    throw new Error(`Subscription ${providerSubId} has no TraceTots metadata`);
  }
  const user = await db.user.findUnique({ where: { id: meta.userId }, select: { id: true } });
  if (!user) throw new Error(`Unknown user ${meta.userId}`);
  const plan = await findPlan(meta.plan, meta.interval as Interval, meta.currency as Currency);
  if (!plan) throw new Error(`No plan ${meta.plan}/${meta.interval}/${meta.currency}`);
  return db.subscription.upsert({
    where: { providerId: providerSubId },
    update: {},
    create: {
      provider,
      providerId: providerSubId,
      providerCustomerId: customerId,
      userId: meta.plan === "SCHOOL" ? meta.userId : meta.userId,
      schoolId: meta.plan === "SCHOOL" ? (meta.schoolId ?? null) : null,
      planId: plan.id,
      status: "INCOMPLETE",
      // Keeps the price it was bought at, even when regional prices change later.
      priceAmount: meta.amount ? Number(meta.amount) : plan.amount,
      priceCurrency: plan.currency,
    },
    include: { plan: true },
  });
}

async function applySubscriptionUpdate(provider: PaymentProvider, e: Extract<BillingEvent, { type: "subscription.updated" }>) {
  const sub = await ensureSubscription(provider, e.providerSubId, e.meta, e.customerId);
  // Only a brand-new subscription gets the welcome email (not recovery from PAST_DUE).
  const becameActive = ACTIVE.has(e.status) && sub.status === "INCOMPLETE";
  const updated = await db.subscription.update({
    where: { id: sub.id },
    data: {
      status: e.status,
      cancelAtPeriodEnd: e.cancelAtPeriodEnd,
      ...(e.currentPeriodEnd ? { currentPeriodEnd: e.currentPeriodEnd } : {}),
      ...(e.customerId ? { providerCustomerId: e.customerId } : {}),
      ...(e.status === "CANCELED" ? { canceledAt: new Date() } : {}),
    },
    include: { plan: true },
  });
  if (becameActive) {
    if (updated.schoolId && updated.userId) {
      // The buyer becomes the school's owner.
      const owner = await db.user.findUnique({ where: { id: updated.userId }, select: { email: true } });
      if (owner) {
        await db.schoolMember.upsert({
          where: { schoolId_email: { schoolId: updated.schoolId, email: owner.email } },
          update: { userId: updated.userId, role: "OWNER", status: "ACTIVE" },
          create: { schoolId: updated.schoolId, userId: updated.userId, email: owner.email, role: "OWNER", status: "ACTIVE" },
        });
      }
    }
    const to = await userEmail(updated.userId);
    if (to) await safeSend(billingEmails.subscriptionStarted(to, planName(updated.plan.code), updated.currentPeriodEnd ?? undefined));
  }
}

async function applyPayment(provider: PaymentProvider, e: Extract<BillingEvent, { type: "payment.succeeded" }>) {
  if (e.purpose === "pack") {
    if (!e.meta.userId || !e.meta.packId) throw new Error(`Pack payment ${e.paymentId} has no metadata`);
    const pack = await db.pack.findUnique({ where: { id: e.meta.packId }, select: { id: true, title: true } });
    if (!pack) throw new Error(`Unknown pack ${e.meta.packId}`);
    const purchase = await db.purchase.upsert({
      where: { providerRef: e.packRef ?? e.paymentId },
      update: {},
      create: { userId: e.meta.userId, packId: pack.id, provider, providerRef: e.packRef ?? e.paymentId, amount: e.amount, currency: e.currency },
    });
    const payment = await db.payment.upsert({
      where: { providerPaymentId: e.paymentId },
      update: { status: "PAID" },
      create: { userId: e.meta.userId, purchaseId: purchase.id, provider, providerPaymentId: e.paymentId, amount: e.amount, currency: e.currency, status: "PAID", description: `Pack: ${pack.title}`, providerInvoiceUrl: e.invoiceUrl, ...countryCheck(e.billingCountry, e.currency) },
    });
    const to = await userEmail(e.meta.userId);
    if (to) await safeSend(billingEmails.receipt(to, `Pack: ${pack.title}`, e.amount, e.currency, `/api/billing/invoices/${payment.id}`));
    return;
  }

  if (!e.providerSubId) throw new Error(`Subscription payment ${e.paymentId} without a subscription`);
  let sub = await ensureSubscription(provider, e.providerSubId, e.meta);
  // A paid invoice means the period is paid for, even if the subscription event hasn't arrived yet.
  if (!ACTIVE.has(sub.status) || (e.periodEnd && (!sub.currentPeriodEnd || e.periodEnd > sub.currentPeriodEnd))) {
    await applySubscriptionUpdate(provider, {
      type: "subscription.updated",
      providerSubId: e.providerSubId,
      status: "ACTIVE",
      currentPeriodEnd: e.periodEnd,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      meta: e.meta,
    });
    sub = (await db.subscription.findUnique({ where: { id: sub.id }, include: { plan: true } }))!;
  }
  const description = `${planName(sub.plan.code)} (${sub.plan.interval === "YEAR" ? "yearly" : "monthly"})${e.renewal ? ", renewal" : ""}`;
  const payment = await db.payment.upsert({
    where: { providerPaymentId: e.paymentId },
    update: { status: "PAID", providerInvoiceUrl: e.invoiceUrl },
    create: { userId: sub.userId, schoolId: sub.schoolId, subscriptionId: sub.id, provider, providerPaymentId: e.paymentId, amount: e.amount, currency: e.currency, status: "PAID", description, providerInvoiceUrl: e.invoiceUrl, ...countryCheck(e.billingCountry, e.currency) },
  });
  // New period → a new reminder can be sent before the next renewal.
  await db.subscription.update({ where: { id: sub.id }, data: { reminderSentFor: null } });
  const to = await userEmail(sub.userId);
  if (to) await safeSend(billingEmails.receipt(to, description, e.amount, e.currency, `/api/billing/invoices/${payment.id}`));
}

async function applyFailure(provider: PaymentProvider, e: Extract<BillingEvent, { type: "payment.failed" }>) {
  const sub = e.providerSubId ? await db.subscription.findUnique({ where: { providerId: e.providerSubId }, include: { plan: true } }) : null;
  await db.payment.upsert({
    where: { providerPaymentId: e.paymentId },
    update: {},
    create: { userId: sub?.userId ?? e.meta.userId ?? null, schoolId: sub?.schoolId, subscriptionId: sub?.id, provider, providerPaymentId: e.paymentId, amount: e.amount, currency: e.currency, status: "FAILED", description: sub ? `${planName(sub.plan.code)} renewal` : "Pack payment" },
  });
  if (sub) {
    if (sub.status === "ACTIVE") await db.subscription.update({ where: { id: sub.id }, data: { status: "PAST_DUE" } });
    const to = await userEmail(sub.userId);
    if (to) await safeSend(billingEmails.paymentFailed(to, planName(sub.plan.code)));
  }
}

async function applyCancel(provider: PaymentProvider, e: Extract<BillingEvent, { type: "subscription.canceled" }>) {
  const sub = await db.subscription.findUnique({ where: { providerId: e.providerSubId }, include: { plan: true } });
  if (!sub || sub.status === "CANCELED") return;
  await db.subscription.update({ where: { id: sub.id }, data: { status: "CANCELED", canceledAt: new Date(), cancelAtPeriodEnd: false } });
  const to = await userEmail(sub.userId);
  if (to) await safeSend(billingEmails.cancelled(to, planName(sub.plan.code)));
}

async function applyRefund(e: Extract<BillingEvent, { type: "refund" }>) {
  const payment = await db.payment.findFirst({ where: { providerPaymentId: { in: e.paymentIds } } });
  if (!payment) {
    console.warn("Refund for unknown payment", e.paymentIds);
    return;
  }
  await db.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } });
  // A refunded pack is no longer owned.
  if (payment.purchaseId) await db.purchase.update({ where: { id: payment.purchaseId }, data: { refunded: true } });
}

/**
 * Records the event once, then applies it. If applying fails, the event stays
 * unprocessed so the provider's automatic retry can complete it later.
 */
export async function handleWebhook(provider: PaymentProvider, eventId: string, type: string, events: BillingEvent[]) {
  const row = await db.webhookEvent.upsert({
    where: { provider_eventId: { provider, eventId } },
    update: {},
    create: { provider, eventId, type },
  });
  if (row.processedAt) return { duplicate: true };
  try {
    for (const e of events) {
      if (e.type === "subscription.updated") await applySubscriptionUpdate(provider, e);
      else if (e.type === "payment.succeeded") await applyPayment(provider, e);
      else if (e.type === "payment.failed") await applyFailure(provider, e);
      else if (e.type === "subscription.canceled") await applyCancel(provider, e);
      else if (e.type === "refund") await applyRefund(e);
    }
    await db.webhookEvent.update({ where: { id: row.id }, data: { processedAt: new Date(), error: null } });
    return { duplicate: false };
  } catch (err) {
    await db.webhookEvent.update({ where: { id: row.id }, data: { error: (err as Error).message.slice(0, 500) } });
    throw err;
  }
}
