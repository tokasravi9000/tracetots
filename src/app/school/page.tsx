import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { BuySchool, InvoiceRequestForm } from "@/components/school/school-forms";
import { CurrencySwitch } from "@/components/billing/currency-switch";
import { ButtonLink } from "@/components/ui/button";
import { detectCurrency } from "@/lib/billing/currency";
import { planPriceFor } from "@/lib/region/prices";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { LIMITS, PLAN_COPY, formatMoney } from "@/config/pricing";

export const metadata: Metadata = {
  title: "TraceTots for schools",
  description: "A School plan for play schools and kindergartens: every sheet, up to 30 teachers, class name tracing and invoices.",
  alternates: { canonical: "/school" },
};

export default function SchoolPage() {
  return (
    <Container>
      <PageIntro title="TraceTots for schools" intro="For play schools, nurseries and kindergartens. One plan for the whole team." crumbs={[{ href: "/", label: "Home" }, { href: "/pricing", label: "Plans" }]} />
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="whats-in" className="flex flex-col gap-4">
          <h2 id="whats-in" className="text-[1.6rem]">What your school gets</h2>
          <ul className="flex flex-col gap-2 text-[1.08rem]">
            {PLAN_COPY.SCHOOL.features.map((f) => (
              <li key={f} className="flex gap-2"><span aria-hidden="true" className="font-bold text-success">✓</span>{f}</li>
            ))}
          </ul>
          <div className="paper mt-2 p-5">
            <h3 className="text-[1.2rem]">Class name tracing</h3>
            <p className="mt-1 text-pencil">Paste your class list (or upload a CSV) and get one PDF with a name tracing sheet for every child. The names are only used to make the PDF and are never saved.</p>
          </div>
          <div className="paper p-5">
            <h3 className="text-[1.2rem]">Your school on every sheet</h3>
            <p className="mt-1 text-pencil">Add your logo, and your school name is printed small in the corner of sheets your teachers make.</p>
          </div>
        </section>
        <Suspense fallback={<div className="h-96" />}>
          <Buy />
        </Suspense>
      </div>
      <section id="invoice" aria-labelledby="invoice-title" className="paper mt-12 scroll-mt-6 p-6 sm:p-8">
        <h2 id="invoice-title" className="text-[1.6rem]">Request an invoice</h2>
        <p className="mt-1 mb-5 max-w-2xl text-pencil">Paying by bank transfer or need a purchase order? Tell us about your school and we’ll email an invoice. We switch your plan on as soon as the payment arrives.</p>
        <InvoiceRequestForm />
      </section>
    </Container>
  );
}

async function Buy() {
  const [{ currency, region }, user] = await Promise.all([detectCurrency(), getCurrentUser()]);
  const ent = await getEntitlements(user?.id);
  const price = (await planPriceFor("SCHOOL", "year", region.code))!;
  const own = user ? await db.schoolMember.findFirst({ where: { userId: user.id, role: "OWNER" }, include: { school: { select: { id: true, name: true } } } }) : null;
  return (
    <aside className="paper flex flex-col gap-4 self-start p-6">
      <p>
        <span className="font-display text-[2.4rem] font-bold">{formatMoney(price.amount, currency)}</span>
        <span className="text-pencil"> / year</span>
      </p>
      <p className="text-pencil">Up to {LIMITS.schoolSeats} teacher accounts. {region.taxNote}</p>
      <CurrencySwitch currency={currency} />
      {ent.plan === "SCHOOL" ? (
        <ButtonLink href="/school/dashboard">Open school dashboard</ButtonLink>
      ) : user ? (
        <BuySchool currency={currency} existing={own?.school ?? null} />
      ) : (
        <div className="flex flex-col gap-2">
          <ButtonLink href="/register?callbackUrl=/school">Create a free account to start</ButtonLink>
          <Link href="/login?callbackUrl=/school" className="font-semibold text-crayon underline">I already have an account</Link>
        </div>
      )}
    </aside>
  );
}
