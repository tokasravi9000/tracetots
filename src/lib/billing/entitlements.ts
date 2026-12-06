import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { LIMITS, type PlanCode } from "@/config/pricing";
import type { MakerKind, Prisma } from "@/generated/prisma/client";

/**
 * The ONE place that decides what a user may do. Pages, API routes, the download
 * route and the makers all call getEntitlements(). Only webhook-confirmed (or
 * admin-granted) Subscription/Purchase rows count.
 */

export const currentPeriod = (d = new Date()) => d.toISOString().slice(0, 7); // "2026-11"

/** Subscriptions that give access right now. */
export function activeSubscriptionWhere(now = new Date()): Prisma.SubscriptionWhereInput {
  const grace = new Date(now.getTime() - LIMITS.graceDays * 86_400_000);
  return {
    OR: [
      { status: { in: ["ACTIVE", "TRIALING"] }, OR: [{ currentPeriodEnd: null }, { currentPeriodEnd: { gt: now } }] },
      // Payment failed but the provider is still retrying: keep access for a few days.
      { status: "PAST_DUE", currentPeriodEnd: { gt: grace } },
    ],
  };
}

export type Entitlements = {
  signedIn: boolean;
  plan: PlanCode;
  premium: boolean;
  /** Where Premium comes from: own subscription, a school, or an admin grant. */
  source: "none" | "subscription" | "school" | "manual";
  school: { id: string; name: string; role: "OWNER" | "TEACHER"; logoKey: string | null; showInFooter: boolean } | null;
  maxChildren: number;
  /** null = unlimited. */
  makerLimit: number | null;
  makerUsed: Record<"NAME_TRACING" | "COUNTING" | "MATHS", number>;
  ownedPackIds: string[];
  showSupplies: boolean;
  subscription: { id: string; status: string; currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean; provider: string; interval: string; currency: string } | null;
};

const ANONYMOUS: Entitlements = {
  signedIn: false,
  plan: "FREE",
  premium: false,
  source: "none",
  school: null,
  maxChildren: LIMITS.childProfiles.FREE,
  makerLimit: LIMITS.freeMakerPerMonth,
  makerUsed: { NAME_TRACING: 0, COUNTING: 0, MATHS: 0 },
  ownedPackIds: [],
  showSupplies: true,
  subscription: null,
};

export const getEntitlements = cache(async (userId: string | null | undefined): Promise<Entitlements> => {
  if (!userId) return ANONYMOUS;
  const now = new Date();
  const [own, membership, purchases, usage] = await Promise.all([
    db.subscription.findFirst({
      where: { userId, schoolId: null, ...activeSubscriptionWhere(now) },
      orderBy: { currentPeriodEnd: "desc" },
      include: { plan: true },
    }),
    db.schoolMember.findFirst({
      where: { userId, status: "ACTIVE", school: { subscriptions: { some: activeSubscriptionWhere(now) } } },
      include: { school: true },
    }),
    db.purchase.findMany({ where: { userId, refunded: false }, select: { packId: true } }),
    db.usageCounter.findMany({ where: { userId, period: currentPeriod(now), kind: { in: ["NAME_TRACING", "COUNTING", "MATHS"] } } }),
  ]);

  const plan: PlanCode = membership ? "SCHOOL" : own ? own.plan.code : "FREE";
  const premium = plan !== "FREE";
  const used = (k: MakerKind) => usage.find((u) => u.kind === k)?.count ?? 0;
  return {
    signedIn: true,
    plan,
    premium,
    source: membership ? "school" : own ? (own.provider === "MANUAL" ? "manual" : "subscription") : "none",
    school: membership
      ? { id: membership.school.id, name: membership.school.name, role: membership.role, logoKey: membership.school.logoKey, showInFooter: membership.school.showInFooter }
      : null,
    maxChildren: LIMITS.childProfiles[plan],
    makerLimit: premium ? null : LIMITS.freeMakerPerMonth,
    makerUsed: { NAME_TRACING: used("NAME_TRACING"), COUNTING: used("COUNTING"), MATHS: used("MATHS") },
    ownedPackIds: [...new Set(purchases.map((p) => p.packId))],
    showSupplies: !premium,
    subscription: own
      ? {
          id: own.id,
          status: own.status,
          currentPeriodEnd: own.currentPeriodEnd,
          cancelAtPeriodEnd: own.cancelAtPeriodEnd,
          provider: own.provider,
          interval: own.plan.interval,
          currency: own.plan.currency,
        }
      : null,
  };
});

/** Can this user download this worksheet? Free sheets: yes. Premium: plan or an owned pack containing it. */
export async function canDownloadWorksheet(ent: Entitlements, worksheet: { id: string; isPremium: boolean }) {
  if (!worksheet.isPremium) return true;
  if (ent.premium) return true;
  if (!ent.ownedPackIds.length) return false;
  return Boolean(await db.packItem.findFirst({ where: { worksheetId: worksheet.id, packId: { in: ent.ownedPackIds } }, select: { packId: true } }));
}

/**
 * Atomically uses one maker sheet. Returns false when the monthly limit is reached.
 * (One conditional upsert, so two quick clicks can't both slip past the limit.)
 */
export async function consumeMakerQuota(userId: string, kind: MakerKind, limit: number | null) {
  const period = currentPeriod();
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "UsageCounter" ("userId", "kind", "period", "count")
    VALUES (${userId}, ${kind}::"MakerKind", ${period}, 1)
    ON CONFLICT ("userId", "kind", "period") DO UPDATE SET "count" = "UsageCounter"."count" + 1
    WHERE ${limit === null} OR "UsageCounter"."count" < ${limit ?? 0}
    RETURNING "count"`;
  return rows.length > 0 && (limit === null || rows[0]!.count <= limit);
}

/** Gives a used sheet back (e.g. when PDF creation failed after counting). */
export async function refundMakerQuota(userId: string, kind: MakerKind) {
  await db.usageCounter.updateMany({ where: { userId, kind, period: currentPeriod(), count: { gt: 0 } }, data: { count: { decrement: 1 } } });
}
