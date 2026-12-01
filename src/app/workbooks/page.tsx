import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { WorkbookCardView } from "@/components/skills/workbook-card";
import { getWorkbooks } from "@/lib/skills/queries";
import { getRegion } from "@/lib/region/server";
import { inSeason } from "@/lib/workbooks/definitions";

export const metadata: Metadata = {
  title: "Workbooks – printable fine motor and cutting skills workbooks",
  description:
    "Printable workbooks for ages 3 to 6: scissor cutting skills, cut and paste, fine motor starter and pre-writing. Cover, parent guide, progress tracker and certificate. A4 and US Letter.",
  alternates: { canonical: "/workbooks" },
};

export default function WorkbooksPage() {
  return (
    <Container>
      <PageIntro
        title="Workbooks"
        intro="Ready-made printable books with a cover for your child’s name, a short parent guide, an “I did it!” tracker and a certificate at the end. Buy one, or get them all with Premium."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <Suspense fallback={<div className="h-[40rem]" />}>
        <List />
      </Suspense>
    </Container>
  );
}

async function List() {
  // Seasonal books depend on today's date, so this part renders per request.
  await connection();
  const [books, region] = await Promise.all([getWorkbooks(), getRegion()]);
  // Region-only books (e.g. Hindi + fine motor for India) show only in their region.
  // Seasonal books show in their season for the visitor's region.
  const shown = books.filter((b) => (!b.regions || b.regions.includes(region.code)) && inSeason(b, region.code));
  if (!shown.length) return <p className="text-pencil">Workbooks are coming soon.</p>;
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {shown.map((w) => (
        <li key={w.slug} className="flex">
          <WorkbookCardView w={w} />
        </li>
      ))}
    </ul>
  );
}
