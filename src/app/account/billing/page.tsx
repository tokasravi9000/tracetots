import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { getEntitlements } from "@/lib/billing/entitlements";
import { BillingActions } from "@/components/billing/billing-actions";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { PLAN_COPY, formatMoney, type Currency } from "@/config/pricing";

export const metadata: Metadata = { title: "Billing" };

const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function BillingPage() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading billing…</p>}>
      <Billing />
    </Suspense>
  );
}

async function Billing() {
  const user = await requireUser("/account/billing");
  const [ent, payments, purchases] = await Promise.all([
    getEntitlements(user.id),
    db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.purchase.findMany({ where: { userId: user.id, refunded: false }, include: { pack: { select: { slug: true, title: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const sub = ent.subscription;
  return (
    <div className="grid max-w-3xl gap-6">
      <section aria-labelledby="plan" className="paper p-5 sm:p-7">
        <h2 id="plan" className="text-[1.4rem]">
          Your plan: {PLAN_COPY[ent.plan].name}
        </h2>
        {ent.source === "school" && ent.school ? (
          <p className="mt-2">
            You get School features through <strong>{ent.school.name}</strong>
            {ent.school.role === "OWNER" ? " (you manage it)" : ""}.{" "}
            <Link href="/school/dashboard" className="font-semibold text-crayon underline">
              School dashboard
            </Link>
          </p>
        ) : null}
        {sub ? (
          <div className="mt-3 flex flex-col gap-3">
            {sub.status === "PAST_DUE" ? (
              <Alert tone="error" title="Your last payment didn’t go through">
                We’ll try again soon and your plan stays active meanwhile. Please check your payment details.
              </Alert>
            ) : null}
            <p>
              {sub.interval === "YEAR" ? "Yearly" : "Monthly"} · paid in {sub.currency} with {sub.provider === "RAZORPAY" ? "Razorpay" : sub.provider === "STRIPE" ? "card (Stripe)" : "an invoice"}
            </p>
            {sub.currentPeriodEnd ? (
              <p className="font-semibold">
                {sub.cancelAtPeriodEnd || sub.provider === "MANUAL" ? `Ends on ${day(sub.currentPeriodEnd)}. It won’t renew.` : `Renews on ${day(sub.currentPeriodEnd)}.`}
              </p>
            ) : null}
            <BillingActions provider={sub.provider} cancelAtPeriodEnd={sub.cancelAtPeriodEnd} />
            {sub.provider === "RAZORPAY" ? (
              <p className="text-[0.95rem] text-pencil">To switch between monthly and yearly, cancel now and choose the new plan when this period ends.</p>
            ) : null}
          </div>
        ) : ent.plan === "FREE" ? (
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-pencil">You’re on the free plan. It stays free.</p>
            <ButtonLink href="/pricing" className="self-start">
              See Premium
            </ButtonLink>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="packs" className="paper p-5 sm:p-7">
        <h2 id="packs" className="text-[1.4rem]">
          My packs
        </h2>
        {purchases.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2">
                <Link href={`/packs/${p.pack.slug}`} className="font-semibold text-crayon underline">
                  {p.pack.title}
                </Link>
                <span className="text-pencil">bought {day(p.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-pencil">
            No packs yet. <Link href="/packs" className="font-semibold text-crayon underline">See packs</Link>
          </p>
        )}
      </section>

      <section aria-labelledby="invoices" className="paper p-5 sm:p-7">
        <h2 id="invoices" className="text-[1.4rem]">
          Payments and invoices
        </h2>
        {payments.length ? (
          <ul className="mt-3 divide-y divide-dashed divide-edge">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  <span className="font-semibold">{p.description}</span>
                  <span className="block text-[0.9rem] text-pencil">
                    {day(p.createdAt)} · {formatMoney(p.amount, p.currency as Currency)} ·{" "}
                    {p.status === "PAID" ? "Paid" : p.status === "REFUNDED" ? "Refunded" : "Failed"}
                  </span>
                </span>
                {p.status !== "FAILED" ? (
                  <a href={`/api/billing/invoices/${p.id}`} className="font-semibold text-crayon underline">
                    Invoice (PDF)
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-pencil">No payments yet.</p>
        )}
      </section>
    </div>
  );
}
