import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { ClassNamesTool } from "@/components/school/class-names-tool";
import { SchoolSettings, TeacherInvites } from "@/components/school/school-forms";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { andika } from "@/lib/fonts";

export const metadata: Metadata = { title: "School dashboard", robots: { index: false } };

export default function SchoolDashboardPage() {
  return (
    <Container>
      <div className={andika.className} hidden aria-hidden="true" />
      <Suspense fallback={<p className="py-10 text-pencil">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </Container>
  );
}

const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

async function Dashboard() {
  const user = await requireUser("/school/dashboard");
  const ent = await getEntitlements(user.id);
  if (ent.plan !== "SCHOOL" || !ent.school) {
    return (
      <div className="py-10">
        <PageIntro title="School dashboard" intro="This page is for schools on the School plan." />
        <ButtonLink href="/school">See the School plan</ButtonLink>
      </div>
    );
  }
  const owner = ent.school.role === "OWNER";
  const [school, sub] = await Promise.all([
    db.school.findUniqueOrThrow({ where: { id: ent.school.id }, include: { members: { orderBy: [{ role: "asc" }, { createdAt: "asc" }] } } }),
    db.subscription.findFirst({ where: { schoolId: ent.school.id }, orderBy: { currentPeriodEnd: "desc" } }),
  ]);
  return (
    <>
      <PageIntro title={school.name} intro={owner ? "Manage your school, teachers and class sheets." : "Make class sheets for your children."} crumbs={[{ href: "/account", label: "My account" }]} />
      <div className="flex flex-col gap-10">
        <section aria-labelledby="class" className="paper p-5 sm:p-7">
          <h2 id="class" className="mb-4 text-[1.5rem]">Class name tracing</h2>
          <ClassNamesTool fontFamily={andika.style.fontFamily} />
        </section>
        {owner ? (
          <>
            <section aria-labelledby="plan" className="paper p-5 sm:p-7">
              <h2 id="plan" className="text-[1.5rem]">Plan</h2>
              <p className="mt-2">
                School plan {sub?.currentPeriodEnd ? `· ${sub.cancelAtPeriodEnd || sub.provider === "MANUAL" ? "ends" : "renews"} on ${day(sub.currentPeriodEnd)}` : ""}
                {sub?.provider === "MANUAL" ? " · paid by invoice" : ""}
              </p>
              <Link href="/account/billing" className="mt-2 inline-block font-semibold text-crayon underline">Billing and invoices</Link>
            </section>
            <section aria-labelledby="teachers" className="paper p-5 sm:p-7">
              <h2 id="teachers" className="mb-3 text-[1.5rem]">Teachers</h2>
              <TeacherInvites members={school.members.map((m) => ({ id: m.id, email: m.email, role: m.role, status: m.status }))} seats={school.seats} />
            </section>
            <section aria-labelledby="details" className="paper p-5 sm:p-7">
              <h2 id="details" className="mb-3 text-[1.5rem]">School details and logo</h2>
              <SchoolSettings school={{ name: school.name, billingName: school.billingName, billingEmail: school.billingEmail, address: school.address, country: school.country, taxId: school.taxId, showInFooter: school.showInFooter, hasLogo: Boolean(school.logoKey) }} />
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}
