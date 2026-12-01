import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { getTaxonomy } from "@/lib/worksheets/queries";

export async function generateStaticParams() {
  const { grades } = await getTaxonomy();
  return grades.map((g) => ({ grade: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/age/[grade]">): Promise<Metadata> {
  const { grade } = await params;
  const g = (await getTaxonomy()).grades.find((x) => x.slug === grade);
  if (!g) return {};
  return {
    title: `Worksheets for ${g.name.toLowerCase()} (${g.localNames})`,
    description: `Free printable tracing, colouring and counting worksheets for children aged ${g.minAge} to ${g.maxAge}.`,
    alternates: { canonical: `/age/${g.slug}` },
  };
}

export default function AgePage({ params, searchParams }: PageProps<"/age/[grade]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <AgeContent params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function AgeContent({ params, searchParams }: PageProps<"/age/[grade]">) {
  const { grade } = await params;
  const g = (await getTaxonomy()).grades.find((x) => x.slug === grade);
  if (!g) notFound();
  return (
    <>
      <PageIntro
        title={`Worksheets for ${g.name.toLowerCase()}`}
        intro={`For children aged ${g.minAge} to ${g.maxAge}, also called ${g.localNames}.`}
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/worksheets", label: "Worksheets" },
        ]}
      />
      <Library basePath={`/age/${g.slug}`} searchParams={searchParams} fixed={{ age: g.slug }} />
    </>
  );
}
