import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { CurrencySwitch } from "@/components/billing/currency-switch";
import { IntervalToggle } from "@/components/billing/interval-toggle";
import { ButtonLink } from "@/components/ui/button";
import { detectCurrency } from "@/lib/billing/currency";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { PLAN_COPY, formatMoney, type Currency } from "@/config/pricing";
import { getPriceTable, yearlyMonthsFree } from "@/lib/region/prices";

export const metadata: Metadata = {
  title: "Plans and prices",
  description: "TraceTots is free to use. Premium unlocks every sheet and unlimited name and counting sheets. Plans for schools too.",
  alternates: { canonical: "/pricing" },
};

const FAQ = [
  ["Can I cancel any time?", "Yes. Cancel in My account → Billing in two clicks. You keep Premium until the end of the period you paid for, and you won’t be charged again."],
  ["Do you give refunds?", "If something isn’t right, write to us within 14 days of a payment and we’ll refund it. Pack refunds remove the pack from your account."],
  ["Is anything taken away from free accounts?", "No. The free library and the free monthly sheets stay free for good. Premium adds extra sheets and unlimited sheet makers."],
  ["Can my school pay by invoice or bank transfer?", "Yes. Use the “Request an invoice” form on the School page. We’ll send an invoice with your school’s details and switch the plan on when the payment arrives."],
  ["Which currency will I pay in?", "You pay in the currency of your billing address: pounds in the UK, euros in the EU, rupees in India (UPI, cards, netbanking with Razorpay) and US dollars everywhere else. The region switcher shows each region’s prices; at checkout the price follows your billing country."],
  ["Is tax included?", "UK and EU prices include VAT. Indian prices include GST. US prices are before sales tax, which is added at checkout where it applies."],
];

export default function PricingPage() {
  return (
    <Container>
      <PageIntro title="Plans and prices" intro="TraceTots is free, and stays free. Premium is for families and teachers who print a lot." crumbs={[{ href: "/", label: "Home" }]} />
      <Suspense fallback={<div className="h-[40rem]" />}>
        <Plans />
      </Suspense>
      <section aria-labelledby="pricing-faq" className="mt-16 max-w-3xl">
        <h2 id="pricing-faq" className="text-[1.7rem]">
          Questions about paying
        </h2>
        <div className="mt-4 divide-y divide-dashed divide-edge border-y border-dashed border-edge">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-1">
              <summary className="min-h-12 cursor-pointer py-3 font-display text-[1.15rem] font-semibold hover:text-crayon">{q}</summary>
              <p className="pb-4 text-pencil">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </Container>
  );
}

function Price({ amount, currency, per, plusTax }: { amount: number; currency: Currency; per: string; plusTax?: boolean }) {
  return (
    <p>
      <span className="font-display text-[2.4rem] font-bold">{formatMoney(amount, currency)}</span>
      <span className="text-pencil"> / {per}</span>
      {plusTax && amount > 0 ? <span className="text-pencil block text-[0.9rem]">+ tax where applicable</span> : null}
    </p>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {items.map((f) => (
        <li key={f} className="flex gap-2">
          <span aria-hidden="true" className="font-bold text-success">
            ✓
          </span>
          {f}
        </li>
      ))}
    </ul>
  );
}

async function Plans() {
  const [{ currency, region }, user, prices] = await Promise.all([detectCurrency(), getCurrentUser(), getPriceTable()]);
  const ent = await getEntitlements(user?.id);
  const pm = { amount: prices.premium_month[region.code] };
  const py = { amount: prices.premium_year[region.code] };
  const sy = { amount: prices.school_year[region.code] };
  const free = yearlyMonthsFree(prices, region.code);
  const plusTax = !region.taxIncluded;
  const card = "paper flex flex-col gap-3 p-6";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <CurrencySwitch currency={currency} />
        <p className="text-[0.95rem] text-pencil">{region.taxNote} {region.payNote}</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <section aria-labelledby="plan-free" className={card}>
          <h2 id="plan-free" className="text-[1.6rem]">{PLAN_COPY.FREE.name}</h2>
          <p className="text-pencil">{PLAN_COPY.FREE.tagline}</p>
          <Price amount={0} currency={currency} per="forever" />
          <p className="font-semibold">What’s free forever:</p>
          <Features items={PLAN_COPY.FREE.features} />
          <div className="mt-auto pt-4">
            {ent.signedIn ? <p className="font-semibold text-success">{ent.plan === "FREE" ? "You’re on this plan" : "Included in your plan"}</p> : <ButtonLink href="/register" variant="secondary">Create free account</ButtonLink>}
          </div>
        </section>

        <section aria-labelledby="plan-premium" className={`${card} border-2 border-crayon`}>
          <h2 id="plan-premium" className="text-[1.6rem]">
            {PLAN_COPY.PREMIUM.name} <span className="ml-1 rounded-full bg-highlight px-2.5 py-0.5 align-middle text-[0.85rem] text-ink">Most popular</span>
          </h2>
          <p className="text-pencil">{PLAN_COPY.PREMIUM.tagline}</p>
          <IntervalToggle
            saving={`${free} months free`}
            monthly={
              <div className="flex flex-col gap-3">
                <Price amount={pm.amount} currency={currency} per="month" plusTax={plusTax} />
                {ent.premium ? <p className="font-semibold text-success">You have {ent.plan === "SCHOOL" ? "School (includes Premium)" : "Premium"}</p> : <CheckoutButton label="Get Premium monthly" returnTo="/pricing" payload={{ kind: "subscription", plan: "PREMIUM", interval: "month", currency }} />}
              </div>
            }
            yearly={
              <div className="flex flex-col gap-3">
                <Price amount={py.amount} currency={currency} per="year" plusTax={plusTax} />
                <p className="text-[0.95rem] text-pencil">That’s {formatMoney(currency === "INR" ? Math.round(py.amount / 1200) * 100 : Math.round(py.amount / 12), currency)} a month: {free} months free.</p>
                {ent.premium ? <p className="font-semibold text-success">You have {ent.plan === "SCHOOL" ? "School (includes Premium)" : "Premium"}</p> : <CheckoutButton label="Get Premium yearly" returnTo="/pricing" payload={{ kind: "subscription", plan: "PREMIUM", interval: "year", currency }} />}
              </div>
            }
          />
          <Features items={PLAN_COPY.PREMIUM.features} />
          <p className="mt-auto pt-3 text-[0.9rem] text-pencil">Cancel any time in two clicks. No hidden fees.</p>
        </section>

        <section aria-labelledby="plan-school" className={card}>
          <h2 id="plan-school" className="text-[1.6rem]">{PLAN_COPY.SCHOOL.name}</h2>
          <p className="text-pencil">{PLAN_COPY.SCHOOL.tagline}</p>
          <Price amount={sy.amount} currency={currency} per="year" plusTax={plusTax} />
          <Features items={PLAN_COPY.SCHOOL.features} />
          <div className="mt-auto flex flex-col gap-2 pt-4">
            <ButtonLink href="/school">See the School plan</ButtonLink>
            <Link href="/school#invoice" className="font-semibold text-crayon underline">
              Request an invoice
            </Link>
          </div>
        </section>
      </div>
      <p className="mt-6 text-pencil">
        Prefer to buy once? <Link href="/packs" className="font-semibold text-crayon underline">See one-time packs</Link>, yours to keep.
      </p>
    </>
  );
}
