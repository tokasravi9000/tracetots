import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { SheetGrid, SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { getNewToday, getNewWorksheets } from "@/lib/worksheets/queries";
import { getRegion } from "@/lib/region/server";
import { regionLanguages } from "@/lib/region";

export const metadata: Metadata = {
  title: "New worksheets",
  description: "Fresh printable worksheets for ages 3 to 6, added every day.",
  alternates: { canonical: "/new" },
};

export default function NewPage() {
  return (
    <Container>
      <PageIntro title="New worksheets" intro="Fresh sheets, newest first." crumbs={[{ href: "/", label: "Home" }]} />
      <Suspense fallback={<SheetGridSkeleton />}>
        <NewSections />
      </Suspense>
    </Container>
  );
}

async function NewSections() {
  const languages = regionLanguages((await getRegion()).code); // Hindi only in India
  const [today, month] = await Promise.all([getNewToday({ limit: 12, languages }), getNewWorksheets(30, { languages })]);
  const todayIds = new Set(today.isToday ? today.items.map((s) => s.id) : []);
  const earlier = month.filter((s) => !todayIds.has(s.id));
  return (
    <div className="flex flex-col gap-14">
      {today.isToday ? (
        <section aria-labelledby="today">
          <h2 id="today" className="text-[1.7rem]">
            <span className="highlight">New today</span>
          </h2>
          <div className="mt-5">
            <SheetGrid sheets={today.items} priorityCount={4} />
          </div>
        </section>
      ) : null}
      <section aria-labelledby="month">
        <h2 id="month" className="text-[1.7rem]">
          Last 30 days
        </h2>
        <div className="mt-5">
          {earlier.length ? (
            <SheetGrid sheets={earlier} />
          ) : (
            <p className="text-pencil">Nothing else new this month.</p>
          )}
        </div>
      </section>
    </div>
  );
}
