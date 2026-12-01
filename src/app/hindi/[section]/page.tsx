import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { HindiGradeLinks, HindiTypeCards } from "@/components/hindi/hindi-nav";
import { getSectionCounts } from "@/lib/worksheets/queries";
import { HINDI_GRADES, HINDI_PAGES, gradeDescription, gradeTitle, isHindiGrade } from "@/config/hindi-seo";

/** /hindi/<type> (e.g. /hindi/swar) or /hindi/<class> (e.g. /hindi/lkg). */
export function generateStaticParams() {
  return [...Object.keys(HINDI_PAGES), ...Object.keys(HINDI_GRADES)].map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/hindi/[section]">): Promise<Metadata> {
  const { section } = await params;
  const path = `/hindi/${section}`;
  const alternates = { canonical: path, languages: { "en-IN": path, "x-default": path } };
  if (isHindiGrade(section)) return { title: { absolute: gradeTitle(section) }, description: gradeDescription(section), alternates };
  const p = HINDI_PAGES[section];
  return p ? { title: { absolute: p.title }, description: p.description, alternates } : {};
}

export default function HindiSectionPage({ params, searchParams }: PageProps<"/hindi/[section]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Content({ params, searchParams }: PageProps<"/hindi/[section]">) {
  const { section } = await params;
  const crumbs = [
    { href: "/", label: "Home" },
    { href: "/hindi", label: "Hindi worksheets" },
  ];
  if (isHindiGrade(section)) {
    const g = HINDI_GRADES[section];
    const { sections } = await getSectionCounts();
    return (
      <>
        <PageIntro title={`${g.name} Hindi worksheets`} intro={`Hindi sheets for ${g.name} (age ${g.ages}): tracing, words, matras and Hindi numbers.`} crumbs={crumbs} />
        <div className="mb-6">
          <HindiGradeLinks current={section} />
        </div>
        <section aria-labelledby="types" className="mb-10">
          <h2 id="types" className="mb-3 text-[1.4rem]">{g.name} by type</h2>
          <HindiTypeCards counts={sections} grade={section} />
        </section>
        <Library basePath={`/hindi/${section}`} searchParams={searchParams} fixed={{ language: "hi", age: g.age }} />
      </>
    );
  }
  const p = HINDI_PAGES[section];
  if (!p) notFound();
  return (
    <>
      <PageIntro
        title={`Hindi ${p.name.toLowerCase()} worksheets`}
        intro={
          <>
            <span lang="hi" className="font-display text-[1.4rem] font-semibold">
              {p.native}
            </span>
            <br />
            {p.description}
          </>
        }
        crumbs={crumbs}
      />
      <div className="mb-8">
        <HindiGradeLinks base={`/hindi/${section}`} />
      </div>
      <Library basePath={`/hindi/${section}`} searchParams={searchParams} fixed={{ language: "hi", section: p.section }} />
    </>
  );
}
