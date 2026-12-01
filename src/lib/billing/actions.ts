"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { findPlan, freshPriceTable, providerPriceRef } from "@/lib/billing/plans";
import { CURRENCIES } from "@/config/pricing";
import { REGIONS, REGION_FOR_CURRENCY, type RegionCode } from "@/config/regions";
import { checkCheckoutCurrency, packItem, planItem, priceLabel } from "@/lib/region/price-table";
import { getRequestCountry } from "@/lib/region/server";
import { providerById, providerFor } from "@/lib/payments";
import type { BillingMeta } from "@/lib/payments/types";

type Result =
  | { ok: true; url: string }
  | { ok: false; message: string; needsLogin?: boolean; mismatch?: { region: RegionCode; price: string } };

const currencyEnum = z.enum(CURRENCIES as [string, ...string[]]).transform((c) => c as (typeof CURRENCIES)[number]);

const checkoutSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("subscription"), plan: z.enum(["PREMIUM", "SCHOOL"]), interval: z.enum(["month", "year"]), currency: currencyEnum, schoolId: z.string().max(40).optional(), confirmBilling: z.boolean().optional() }),
  z.object({ kind: z.literal("pack"), packId: z.string().max(40), currency: currencyEnum, confirmBilling: z.boolean().optional() }),
]);

const NOT_READY = (c: string) => `Payments in ${c} aren’t switched on yet. Please contact us.`;

/** Starts a checkout. Nothing is unlocked here: access only changes when the provider's webhook confirms payment. */
export async function startCheckoutAction(input: unknown): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsLogin: true, message: "Please sign in first." };
  if (!user.emailVerified) return { ok: false, message: "Please confirm your email address first." };
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Something went wrong. Please try again." };
  const d = parsed.data;
  const region = REGION_FOR_CURRENCY[d.currency];
  const prices = await freshPriceTable();
  const item = d.kind === "subscription" ? planItem(d.plan, d.interval) : null;

  // The switcher only changes displayed prices: the currency must fit the billing country.
  // Before checkout we use the connection's country; the visitor can confirm a different
  // billing address (not for rupees). The provider's billing country is checked again in
  // the webhook and mismatches are flagged for admin review.
  const country = await getRequestCountry();
  const check = checkCheckoutCurrency(d.currency, country);
  if (!check.ok && (d.currency === "INR" || !d.confirmBilling)) {
    const local = check.billingRegion;
    let amount = item ? prices[item][local] : 0;
    if (d.kind === "pack") {
      const p = await db.pack.findFirst({ where: { id: d.packId }, select: { priceTier: true } });
      amount = prices[packItem(p?.priceTier ?? "small")][local];
    }
    return { ok: false, message: check.message, mismatch: { region: local, price: priceLabel(amount, local) } };
  }
  const provider = providerFor(d.currency);
  if (!provider.configured()) return { ok: false, message: NOT_READY(d.currency) };

  const ent = await getEntitlements(user.id);
  const customer = await db.subscription.findFirst({
    where: { userId: user.id, provider: provider.id, providerCustomerId: { not: null } },
    orderBy: { createdAt: "desc" },
    select: { providerCustomerId: true },
  });

  try {
    if (d.kind === "subscription") {
      if (ent.plan === d.plan || (ent.plan === "SCHOOL" && d.plan === "PREMIUM")) return { ok: false, message: "You already have this plan." };
      if (ent.source === "subscription" && d.plan === "PREMIUM") return { ok: false, message: "You already have Premium. Change plans from Billing." };
      if (d.plan === "SCHOOL") {
        const school = d.schoolId ? await db.school.findUnique({ where: { id: d.schoolId }, include: { members: { where: { userId: user.id, role: "OWNER" } } } }) : null;
        if (!school?.members.length) return { ok: false, message: "Please add your school details first." };
      }
      const plan = await findPlan(d.plan, d.interval, d.currency);
      const priceId = item ? await providerPriceRef(item, region, d.interval) : null;
      if (!plan || !priceId) return { ok: false, message: NOT_READY(d.currency) };
      const meta: BillingMeta = { kind: "subscription", userId: user.id, plan: d.plan, interval: d.interval, currency: d.currency, schoolId: d.schoolId, amount: String(plan.amount) };
      return { ok: true, ...(await provider.createCheckout({ kind: "subscription", priceId, interval: d.interval, meta, email: user.email, name: user.name, customerId: customer?.providerCustomerId })) };
    }

    const pack = await db.pack.findFirst({ where: { id: d.packId, published: true } });
    if (!pack) return { ok: false, message: "That pack isn’t available." };
    if (ent.ownedPackIds.includes(pack.id)) return { ok: false, message: "You already own this pack." };
    const amount = prices[packItem(pack.priceTier)][region];
    if (!amount) return { ok: false, message: "That pack has no price yet." };
    const meta: BillingMeta = { kind: "pack", userId: user.id, packId: pack.id, currency: d.currency, amount: String(amount) };
    return { ok: true, ...(await provider.createCheckout({ kind: "pack", amount, currency: d.currency, title: `TraceTots ${pack.priceTier === "workbook" ? "workbook" : "pack"}: ${pack.title}`, meta, email: user.email, name: user.name, customerId: customer?.providerCustomerId, taxInclusive: REGIONS[region].taxIncluded })) };
  } catch (e) {
    console.error("Checkout failed:", e);
    return { ok: false, message: "We couldn’t start the payment. Please try again in a minute." };
  }
}

/** Stripe: opens the Customer Portal (change plan, cancel, invoices). */
export async function openBillingPortalAction(): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsLogin: true, message: "Please sign in first." };
  const sub = await db.subscription.findFirst({ where: { userId: user.id, provider: "STRIPE", providerCustomerId: { not: null } }, orderBy: { createdAt: "desc" } });
  if (!sub?.providerCustomerId) return { ok: false, message: "No card payments found for your account." };
  try {
    const url = await providerById("STRIPE")!.manageUrl(sub.providerCustomerId);
    return url ? { ok: true, url } : { ok: false, message: "Billing portal unavailable." };
  } catch (e) {
    console.error(e);
    return { ok: false, message: "We couldn’t open the billing portal. Please try again." };
  }
}

/** Razorpay (and Stripe as a fallback): cancel at the end of the paid period. */
export async function cancelSubscriptionAction(): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  const ent = await getEntitlements(user.id);
  if (!ent.subscription) return { ok: false, message: "You don’t have a subscription to cancel." };
  const sub = await db.subscription.findUniqueOrThrow({ where: { id: ent.subscription.id } });
  const provider = providerById(sub.provider);
  try {
    if (provider) await provider.cancelAtPeriodEnd(sub.providerId);
    await db.subscription.update({ where: { id: sub.id }, data: { cancelAtPeriodEnd: true } });
    return { ok: true, message: "Done. Your plan stays active until the end of the period you paid for, then it won’t renew." };
  } catch (e) {
    console.error(e);
    return { ok: false, message: "We couldn’t cancel right now. Please try again or contact us." };
  }
}
