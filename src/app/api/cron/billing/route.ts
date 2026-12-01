import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { billingEmails } from "@/lib/email/templates-billing";
import { planName } from "@/lib/billing/plans";

/**
 * Daily billing housekeeping (Vercel Cron, see vercel.json):
 * - "renews in 3 days" reminder for yearly plans (once per period)
 * - ends admin-granted (manual) plans whose end date has passed
 */
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;
  if (!expected || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const in3Days = new Date(now.getTime() + 3 * 86_400_000);
  const due = await db.subscription.findMany({
    where: { status: "ACTIVE", cancelAtPeriodEnd: false, provider: { not: "MANUAL" }, plan: { interval: "YEAR" }, currentPeriodEnd: { gt: now, lte: in3Days } },
    include: { plan: true, user: { select: { email: true } } },
  });
  let reminders = 0;
  for (const sub of due) {
    if (!sub.user || (sub.reminderSentFor && sub.currentPeriodEnd && sub.reminderSentFor.getTime() === sub.currentPeriodEnd.getTime())) continue;
    await sendEmail(billingEmails.renewalReminder(sub.user.email, planName(sub.plan.code), sub.plan.amount, sub.plan.currency, sub.currentPeriodEnd!));
    await db.subscription.update({ where: { id: sub.id }, data: { reminderSentFor: sub.currentPeriodEnd } });
    reminders++;
  }
  const expired = await db.subscription.updateMany({ where: { provider: "MANUAL", status: "ACTIVE", currentPeriodEnd: { lte: now } }, data: { status: "EXPIRED" } });
  return NextResponse.json({ reminders, manualExpired: expired.count });
}
