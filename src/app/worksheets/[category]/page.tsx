import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { CategoryFestivalCallouts } from "@/components/festivals/festival-parts";
import { Library, SectionChips } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { getTaxonomy } from "@/lib/worksheets/queries";

export async function generateStaticParams() {
  const { categories } = await getTaxonomy();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/worksheets/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = (await getTaxonomy()).categories.find((x) => x.slug === category);
  if (!c) return {};
  return {
    title: `${c.name} worksheets`,
    description: `${c.description} Free printable sheets for ages 3 to 6.`,
    alternates: { canonical: `/worksheets/${c.slug}` },
  };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/worksheets/[category]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function CategoryContent({ params, searchParams }: PageProps<"/worksheets/[category]">) {
  const { category } = await params;
  const c = (await getTaxonomy()).categories.find((x) => x.slug === category);
  if (!c) notFound();
  return (
    <>
      <PageIntro
        title={c.name}
        intro={c.description}
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/worksheets", label: "Worksheets" },
        ]}
      />
      <div className="mb-6">
        <SectionChips category={c.slug} />
      </div>
      <Suspense>
        <CategoryFestivalCallouts category={c.slug} />
      </Suspense>
      {c.slug === "counting" ? (
        <p className="mb-6">
          Adding, taking away, times tables or division? See{" "}
          <Link href="/maths" className="text-crayon font-semibold underline underline-offset-2">
            maths worksheets for Nursery to Class 5
          </Link>
          .
        </p>
      ) : null}
      <Library basePath={`/worksheets/${c.slug}`} searchParams={searchParams} fixed={{ category: c.slug }} />
    </>
  );
}
