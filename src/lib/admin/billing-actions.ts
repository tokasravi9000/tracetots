"use server";

import { randomBytes } from "node:crypto";
import { isEnabledLanguage, scriptFor } from "@/config/languages";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { findPlan } from "@/lib/billing/plans";
import { providerById } from "@/lib/payments";
import { LIMITS } from "@/config/pricing";
import { PACK_TIER_ITEM } from "@/config/prices";

type R = { ok: boolean; message?: string };
const FORBIDDEN: R = { ok: false, message: "Only admins can do that." };
async function admin() {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
}
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";

const grantSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the account’s email."),
  plan: z.enum(["PREMIUM", "SCHOOL"]),
  until: z.coerce.date().refine((d) => d > new Date(), "Pick a date in the future."),
  currency: z.enum(["INR", "EUR", "GBP", "USD"]),
  schoolName: z.string().trim().max(80).optional().or(z.literal("")),
  amount: z.coerce.number().min(0).max(10_000_000).optional(),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

/** Gives Premium or School without a card payment (e.g. bank transfer). Optionally records the payment for an invoice. */
export async function grantPlanAction(input: unknown): Promise<R> {
  const me = await admin();
  if (!me) return FORBIDDEN;
  const parsed = grantSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: first(parsed.error) };
  const d = parsed.data;
  const user = await db.user.findUnique({ where: { email: d.email } });
  if (!user) return { ok: false, message: "No account with that email. Ask them to sign up first." };
  const plan = await findPlan(d.plan, "year", d.currency);
  if (!plan) return { ok: false, message: "Plan not found." };

  let schoolId: string | null = null;
  if (d.plan === "SCHOOL") {
    const own = await db.schoolMember.findFirst({ where: { userId: user.id, role: "OWNER" } });
    schoolId = own?.schoolId ?? (await db.school.create({ data: { name: d.schoolName || `${user.name ?? user.email}’s school`, seats: LIMITS.schoolSeats, members: { create: { userId: user.id, email: user.email, role: "OWNER", status: "ACTIVE" } } } })).id;
  }
  const sub = await db.subscription.create({
    data: { userId: user.id, schoolId, planId: plan.id, provider: "MANUAL", providerId: `manual_${randomBytes(8).toString("hex")}`, status: "ACTIVE", currentPeriodEnd: d.until, note: `${d.note ? `${d.note} · ` : ""}granted by ${me.email}` },
  });
  if (d.amount) {
    await db.payment.create({
      data: { userId: user.id, schoolId, subscriptionId: sub.id, provider: "MANUAL", providerPaymentId: `manual_pay_${randomBytes(8).toString("hex")}`, amount: Math.round(d.amount * 100), currency: d.currency, status: "PAID", description: `${d.plan === "SCHOOL" ? "School" : "Premium"} (yearly), bank transfer` },
    });
  }
  return { ok: true, message: `${d.plan === "SCHOOL" ? "School" : "Premium"} given to ${d.email} until ${d.until.toDateString()}.` };
}

/** Manual grants end now. Card/UPI subscriptions are cancelled at the provider (no further renewals). */
export async function revokeSubscriptionAction(id: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  if (typeof id !== "string") return { ok: false };
  const sub = await db.subscription.findUnique({ where: { id } });
  if (!sub) return { ok: false, message: "Not found." };
  if (sub.provider === "MANUAL") {
    await db.subscription.update({ where: { id }, data: { status: "CANCELED", canceledAt: new Date(), currentPeriodEnd: new Date() } });
    return { ok: true, message: "Access removed." };
  }
  try {
    await providerById(sub.provider)?.cancelAtPeriodEnd(sub.providerId);
    await db.subscription.update({ where: { id }, data: { cancelAtPeriodEnd: true } });
    return { ok: true, message: "Cancelled at the provider. Access ends at the end of the paid period." };
  } catch (e) {
    return { ok: false, message: `Provider error: ${(e as Error).message}` };
  }
}

export async function setInvoiceRequestStatusAction(id: unknown, status: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const s = z.enum(["NEW", "INVOICED", "ACTIVATED", "CLOSED"]).safeParse(status);
  if (typeof id !== "string" || !s.success) return { ok: false };
  await db.invoiceRequest.update({ where: { id }, data: { status: s.data } });
  return { ok: true };
}

const packSchema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().trim().min(3).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only.").max(80),
  description: z.string().trim().min(10).max(600),
  priceTier: z.enum(Object.keys(PACK_TIER_ITEM) as [string, ...string[]]),
  language: z.string().refine(isEnabledLanguage, "Choose a language.").default("en"),
  published: z.boolean(),
  sheets: z.string().max(20000),
});

/** Create/edit a pack. Sheets are listed by their web address (slug), one per line, in order. */
export async function savePackAction(input: unknown): Promise<R & { id?: string; missing?: string[] }> {
  if (!(await admin())) return FORBIDDEN;
  const parsed = packSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: first(parsed.error) };
  const d = parsed.data;
  const slugs = [...new Set(d.sheets.split(/\s+/).map((s) => s.trim().replace(/^.*\/worksheet\//, "")).filter(Boolean))];
  const found = await db.worksheet.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
  const missing = slugs.filter((s) => !found.some((f) => f.slug === s));
  if (missing.length) return { ok: false, message: `These sheets don’t exist: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? "…" : ""}`, missing };
  const clash = await db.pack.findUnique({ where: { slug: d.slug } });
  if (clash && clash.id !== d.id) return { ok: false, message: "Another pack uses that address." };
  const data = { title: d.title, slug: d.slug, description: d.description, priceTier: d.priceTier, language: d.language, script: scriptFor(d.language), published: d.published };
  const pack = d.id ? await db.pack.update({ where: { id: d.id }, data }) : await db.pack.create({ data });
  await db.packItem.deleteMany({ where: { packId: pack.id } });
  await db.packItem.createMany({ data: slugs.map((s, position) => ({ packId: pack.id, worksheetId: found.find((f) => f.slug === s)!.id, position })) });
  updateTag("packs");
  updateTag("worksheets");
  return { ok: true, id: pack.id, message: `Saved with ${slugs.length} sheets.` };
}

const supplySchema = z.object({
  id: z.string().max(40).optional(),
  name: z.string().trim().min(2).max(80),
  url: z.string().trim().url("Enter the full link, starting with https://").max(500),
  imageUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  category: z.enum(["tracing", "drawing", "counting", "puzzles", "general"]),
  note: z.string().trim().min(5).max(200),
  active: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export async function saveSupplyAction(input: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const parsed = supplySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: first(parsed.error) };
  const { id, ...d } = parsed.data;
  const data = { ...d, imageUrl: d.imageUrl || null };
  if (id) await db.affiliateProduct.update({ where: { id }, data });
  else await db.affiliateProduct.create({ data });
  updateTag("supplies");
  return { ok: true, message: "Saved." };
}

export async function deleteSupplyAction(id: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  if (typeof id !== "string") return { ok: false };
  await db.affiliateProduct.delete({ where: { id } }).catch(() => {});
  updateTag("supplies");
  return { ok: true };
}
