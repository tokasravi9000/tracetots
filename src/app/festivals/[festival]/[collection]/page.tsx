import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { CollectionChips, festivalPath } from "@/components/festivals/festival-parts";
import { Sp } from "@/components/region/regional-text";
import { FESTIVALS, collectionBySlug, festivalBySlug, type Festival } from "@/config/festivals";
import { getTaggedCounts } from "@/lib/worksheets/queries";
import { breadcrumbJsonLd, jsonLdHtml } from "@/lib/maths/seo";

export function generateStaticParams() {
  return FESTIVALS.flatMap((f) => f.collections.map((c) => ({ festival: f.slug, collection: c.slug })));
}

async function find(params: PageProps<"/festivals/[festival]/[collection]">["params"]) {
  const { festival, collection } = await params;
  const f = festivalBySlug(festival);
  const c = f && collectionBySlug(f, collection);
  return f && c ? { f, c } : null;
}

export async function generateMetadata({ params }: PageProps<"/festivals/[festival]/[collection]">): Promise<Metadata> {
  const found = await find(params);
  if (!found) return {};
  const { f, c } = found;
  return {
    title: { absolute: c.metaTitle },
    description: c.description,
    alternates: { canonical: festivalPath(f, c.slug) },
  };
}

export default function FestivalCollectionPage({
  params,
  searchParams,
}: PageProps<"/festivals/[festival]/[collection]">) {
  return (
    <Suspense
      fallback={
        <Container>
          <SheetGridSkeleton />
        </Container>
      }
    >
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionContent({ params, searchParams }: PageProps<"/festivals/[festival]/[collection]">) {
  const found = await find(params);
  if (!found) notFound();
  const { f, c } = found;
  const jsonLd = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Festivals", path: "/festivals" },
    { name: f.h1, path: festivalPath(f) },
    { name: c.h1, path: festivalPath(f, c.slug) },
  ]);
  return (
    <Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <PageIntro
        title={<Sp>{c.h1}</Sp>}
        intro={<Sp>{c.intro}</Sp>}
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/festivals", label: "Festivals" },
          { href: festivalPath(f), label: f.h1 },
        ]}
      />
      <Suspense fallback={<div className="h-11" />}>
        <Chips festival={f} current={c.slug} />
      </Suspense>
      <div className="mt-6">
        <Suspense fallback={<SheetGridSkeleton />}>
          <Library
            basePath={festivalPath(f, c.slug)}
            searchParams={searchParams}
            fixed={{ tags: f.tags, category: c.category }}
          />
        </Suspense>
      </div>
    </Container>
  );
}

async function Chips({ festival, current }: { festival: Festival; current: string }) {
  const counts = await getTaggedCounts(festival.tags);
  return <CollectionChips festival={festival} counts={counts.byCategory} current={current} />;
}
