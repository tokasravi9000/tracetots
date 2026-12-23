import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { CategoryFestivalCallouts } from "@/components/festivals/festival-parts";
import { FESTIVALS } from "@/config/festivals";
import { Library, SectionChips } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { getTaxonomy } from "@/lib/worksheets/queries";

export async function generateStaticParams() {
  const { sections } = await getTaxonomy();
  return sections.map((s) => ({ category: s.categorySlug, section: s.slug }));
}

async function find(category: string, section: string) {
  const { sections, categories } = await getTaxonomy();
  const s = sections.find((x) => x.slug === section && x.categorySlug === category);
  const c = categories.find((x) => x.slug === category);
  return s && c ? { s, c } : null;
}

export async function generateMetadata({ params }: PageProps<"/worksheets/[category]/[section]">): Promise<Metadata> {
  const { category, section } = await params;
  const found = await find(category, section);
  if (!found) return {};
  return {
    title: `${found.s.name} worksheets`,
    description: `${found.s.description} Free printable sheets for ages 3 to 6.`,
    // Skill sections live at /skills/<section>; this URL is a duplicate.
    alternates: { canonical: category === "skills" ? `/skills/${section}` : `/worksheets/${category}/${section}` },
  };
}

export default function SectionPage({ params, searchParams }: PageProps<"/worksheets/[category]/[section]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <SectionContent params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function SectionContent({ params, searchParams }: PageProps<"/worksheets/[category]/[section]">) {
  const { category, section } = await params;
  const found = await find(category, section);
  if (!found) notFound();
  return (
    <>
      <PageIntro
        title={found.s.name}
        intro={found.s.description}
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/worksheets", label: "Worksheets" },
          { href: `/worksheets/${category}`, label: found.c.name },
        ]}
      />
      <div className="mb-6">
        <SectionChips category={category} current={section} />
      </div>
      {/* Not on a festival's own section (Christmas tracing): it is already that. */}
      {!FESTIVALS.some((f) => section.startsWith(`${f.slug}-`)) ? (
        <Suspense>
          <CategoryFestivalCallouts category={category} />
        </Suspense>
      ) : null}
      <Library
        basePath={`/worksheets/${category}/${section}`}
        searchParams={searchParams}
        fixed={{ category, section }}
      />
    </>
  );
}
