import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionButton, ActionForm, Field } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { grantPlanAction, revokeSubscriptionAction, setInvoiceRequestStatusAction } from "@/lib/admin/billing-actions";
import { CURRENCIES, formatMoney, type Currency } from "@/config/pricing";
import Link from "next/link";
import { razorpayProvider, stripeProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Billing" };

const day = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default function AdminBillingPage({ searchParams }: PageProps<"/admin/billing">) {
  return (
    <>
      <h1 className="text-[2rem]">Billing</h1>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <Billing searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Billing({ searchParams }: Pick<PageProps<"/admin/billing">, "searchParams">) {
  await requireAdmin();
  const status = (await searchParams).status;
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 11, 1);
  since.setUTCHours(0, 0, 0, 0);
  const [plans, subs, revenue, requests, counts, flagged] = await Promise.all([
    db.plan.findMany({ orderBy: [{ code: "asc" }, { interval: "asc" }, { currency: "asc" }], include: { _count: { select: { subscriptions: { where: { status: { in: ["ACTIVE", "TRIALING", "PAST_DUE"] } } } } } } }),
    db.subscription.findMany({
      where: typeof status === "string" && status ? { status: status as never } : {},
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: { plan: true, user: { select: { email: true } }, school: { select: { name: true } } },
    }),
    db.$queryRaw<{ month: string; currency: string; paid: bigint; refunded: bigint; count: bigint }[]>`
      SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month, currency,
        COALESCE(SUM(amount) FILTER (WHERE status = 'PAID'), 0) AS paid,
        COALESCE(SUM(amount) FILTER (WHERE status = 'REFUNDED'), 0) AS refunded,
        COUNT(*) FILTER (WHERE status = 'PAID') AS count
      FROM "Payment" WHERE "createdAt" >= ${since} GROUP BY 1, 2 ORDER BY 1 DESC, 2`,
    db.invoiceRequest.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    db.subscription.groupBy({ by: ["status"], _count: true }),
    db.payment.findMany({ where: { countryMismatch: true }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { email: true } } } }),
  ]);
  const months = [...new Set(revenue.map((r) => r.month))];
  const cell = (m: string, c: string) => revenue.find((r) => r.month === m && r.currency === c);

  return (
    <div className="mt-6 flex flex-col gap-10">
      <section aria-labelledby="plans" className="paper p-5">
        <h2 id="plans" className="text-[1.4rem]">Plans and prices</h2>
        <p className="mt-1 text-[0.95rem] text-pencil">
          Current prices per currency. Change them in <Link href="/admin/prices" className="font-semibold text-crayon underline">Plans &amp; prices</Link>; provider prices are created automatically. Stripe: {stripeProvider.configured() ? "connected" : "not set up"} · Razorpay: {razorpayProvider.configured() ? "connected" : "not set up"}.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left tabular-nums">
            <thead><tr className="border-b-2 border-edge"><th className="py-2">Plan</th><th>Period</th><th>Price</th><th>Rows</th><th className="text-right">Active</th></tr></thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id} className="border-b border-dashed border-edge">
                  <td className="py-2">{p.code === "SCHOOL" ? "School" : "Premium"}</td>
                  <td>{p.interval === "YEAR" ? "Yearly" : "Monthly"}</td>
                  <td>{formatMoney(p.amount, p.currency as Currency)}</td>
                  <td>{p.currency}</td>
                  <td className="text-right">{p._count.subscriptions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {flagged.length ? (
        <section aria-labelledby="flagged" className="paper border-danger border-2 p-5">
          <h2 id="flagged" className="text-[1.4rem]">Billing country doesn’t match currency</h2>
          <p className="mt-1 text-[0.95rem] text-pencil">These payments were made in a currency meant for another region. Check them and refund if needed.</p>
          <ul className="mt-3 flex flex-col gap-1">
            {flagged.map((f) => (
              <li key={f.id}>{day(f.createdAt)} · {f.user?.email ?? "—"} · {formatMoney(f.amount, f.currency)} · billing country {f.billingCountry} · {f.description}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="revenue" className="paper p-5">
        <h2 id="revenue" className="text-[1.4rem]">Revenue per month</h2>
        <p className="mt-1 text-[0.95rem] text-pencil">Paid amounts (refunds shown separately). Currencies are never added together.</p>
        {months.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left tabular-nums">
              <thead><tr className="border-b-2 border-edge"><th className="py-2">Month</th>{CURRENCIES.map((c) => <th key={c} className="text-right">{c}</th>)}<th className="text-right">Payments</th><th className="text-right">Refunds</th></tr></thead>
              <tbody>
                {months.map((m) => {
                  const cells = CURRENCIES.map((c) => [c, cell(m, c)] as const);
                  const refunds = cells.filter(([, x]) => x && Number(x.refunded)).map(([c, x]) => formatMoney(Number(x!.refunded), c)).join(" + ");
                  return (
                    <tr key={m} className="border-b border-dashed border-edge">
                      <td className="py-2">{m}</td>
                      {cells.map(([c, x]) => <td key={c} className="text-right">{formatMoney(Number(x?.paid ?? 0), c)}</td>)}
                      <td className="text-right">{cells.reduce((n, [, x]) => n + Number(x?.count ?? 0), 0)}</td>
                      <td className="text-right">{refunds || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-pencil">No payments yet.</p>
        )}
      </section>

      <section aria-labelledby="grant" className="paper p-5">
        <h2 id="grant" className="mb-3 text-[1.4rem]">Give Premium or School by hand</h2>
        <ActionForm action={grantPlanAction} submitLabel="Give access">
          <Field label="Account email"><input name="email" type="email" required className={field} /></Field>
          <Field label="Plan"><select name="plan" className={field}><option value="PREMIUM">Premium</option><option value="SCHOOL">School</option></select></Field>
          <Field label="Until"><input name="until" type="date" required className={field} /></Field>
          <Field label="Currency"><select name="currency" className={field}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          <Field label="School name (School only)"><input name="schoolName" className={field} /></Field>
          <Field label="Amount received (optional, creates an invoice)"><input name="amount" type="number" step="0.01" min="0" className={field} /></Field>
          <Field label="Note" wide><input name="note" placeholder="e.g. Bank transfer ref 1234" className={field} /></Field>
        </ActionForm>
      </section>

      <section aria-labelledby="subs" className="paper p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="subs" className="text-[1.4rem]">Subscriptions</h2>
          <nav aria-label="Filter" className="flex flex-wrap gap-2 text-[0.95rem]">
            {["", "ACTIVE", "PAST_DUE", "CANCELED", "EXPIRED"].map((s) => (
              <a key={s} href={s ? `?status=${s}` : "?"} aria-current={(status ?? "") === s ? "page" : undefined} className="rounded-full border-2 border-edge px-3 aria-[current=page]:border-crayon aria-[current=page]:text-crayon">
                {s || "All"} {s ? `(${counts.find((c) => c.status === s)?._count ?? 0})` : ""}
              </a>
            ))}
          </nav>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-[0.95rem]">
            <thead><tr className="border-b-2 border-edge"><th className="py-2">Who</th><th>Plan</th><th>Provider</th><th>Status</th><th>Until</th><th /></tr></thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id} className="border-b border-dashed border-edge align-top">
                  <td className="py-2">{s.user?.email ?? "deleted account"}{s.school ? <span className="block text-pencil">{s.school.name}</span> : null}</td>
                  <td>{s.plan.code === "SCHOOL" ? "School" : "Premium"} · {s.plan.interval === "YEAR" ? "yearly" : "monthly"} · {s.plan.currency}</td>
                  <td>{s.provider.toLowerCase()}</td>
                  <td>{s.status.toLowerCase().replace("_", " ")}{s.cancelAtPeriodEnd ? " (ends)" : ""}</td>
                  <td>{day(s.currentPeriodEnd)}</td>
                  <td>{["ACTIVE", "PAST_DUE", "TRIALING"].includes(s.status) && !s.cancelAtPeriodEnd ? <ActionButton action={revokeSubscriptionAction as never} args={[s.id]} label={s.provider === "MANUAL" ? "Revoke now" : "Cancel renewal"} confirm="Are you sure?" variant="danger" /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!subs.length ? <p className="mt-2 text-pencil">None.</p> : null}
        </div>
      </section>

      <section aria-labelledby="requests" className="paper p-5">
        <h2 id="requests" className="text-[1.4rem]">School invoice requests</h2>
        <ul className="mt-3 divide-y divide-dashed divide-edge">
          {requests.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <span>
                <strong>{r.schoolName}</strong> ({r.country}) · {r.teachers} teachers · {r.status.toLowerCase()}
                <span className="block text-[0.95rem] text-pencil">{r.contactName} · {r.email}{r.phone ? ` · ${r.phone}` : ""} · {day(r.createdAt)}</span>
                <span className="block text-[0.95rem] text-pencil">{r.address}{r.taxId ? ` · Tax ID ${r.taxId}` : ""}</span>
                {r.notes ? <span className="block text-[0.95rem]">“{r.notes}”</span> : null}
              </span>
              <span className="flex flex-wrap gap-2">
                {(["INVOICED", "ACTIVATED", "CLOSED"] as const).filter((s) => s !== r.status).map((s) => (
                  <ActionButton key={s} action={setInvoiceRequestStatusAction as never} args={[r.id, s]} label={`Mark ${s.toLowerCase()}`} />
                ))}
              </span>
            </li>
          ))}
          {!requests.length ? <li className="py-2 text-pencil">No requests yet.</li> : null}
        </ul>
        <p className="mt-2 text-[0.9rem] text-pencil">After the bank transfer arrives, use “Give Premium or School by hand” above with the school owner’s email, then mark the request as activated.</p>
      </section>
    </div>
  );
}
