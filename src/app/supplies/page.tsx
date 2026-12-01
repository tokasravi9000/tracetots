import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { DISCLOSURE, SupplyCard } from "@/components/billing/supplies";
import { getSupplies } from "@/lib/billing/supplies";

export const metadata: Metadata = {
  title: "Helpful supplies",
  description: "Pencils, crayons and other simple things that make worksheets easier for small hands.",
  alternates: { canonical: "/supplies" },
};

const GROUPS: Record<string, string> = { tracing: "For tracing and writing", drawing: "For drawing and colouring", counting: "For counting", puzzles: "For puzzles", general: "Handy for any sheet" };

export default function SuppliesPage() {
  return (
    <Container className="max-w-4xl">
      <PageIntro title="Helpful supplies" intro="Simple things we like for small hands. You don’t need any of them to use TraceTots." crumbs={[{ href: "/", label: "Home" }]} />
      <p className="mb-6 rounded-md bg-paper p-3 text-[0.95rem] text-pencil">{DISCLOSURE}</p>
      <Suspense fallback={<div className="h-64" />}>
        <List />
      </Suspense>
    </Container>
  );
}

async function List() {
  const items = await getSupplies();
  const groups = Object.keys(GROUPS).filter((g) => items.some((i) => i.category === g));
  return (
    <div className="flex flex-col gap-8">
      {groups.map((g) => (
        <section key={g} aria-labelledby={`g-${g}`}>
          <h2 id={`g-${g}`} className="mb-3 text-[1.4rem]">{GROUPS[g]}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.filter((i) => i.category === g).map((i) => (
              <li key={i.id}><SupplyCard item={i} /></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
