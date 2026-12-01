import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { HindiGradeLinks } from "@/components/hindi/hindi-nav";
import { HINDI_GRADES, HINDI_PAGES, isHindiGrade, sectionGradeTitle } from "@/config/hindi-seo";

/** e.g. /hindi/swar/lkg, /hindi/matra/ukg */
export function generateStaticParams() {
  return Object.keys(HINDI_PAGES).flatMap((section) => Object.keys(HINDI_GRADES).map((grade) => ({ section, grade })));
}

export async function generateMetadata({ params }: PageProps<"/hindi/[section]/[grade]">): Promise<Metadata> {
  const { section, grade } = await params;
  const p = HINDI_PAGES[section];
  if (!p || !isHindiGrade(grade)) return {};
  const path = `/hindi/${section}/${grade}`;
  return {
    title: { absolute: sectionGradeTitle(p, grade) },
    description: `${HINDI_GRADES[grade].name} (age ${HINDI_GRADES[grade].ages}): ${p.description}`,
    alternates: { canonical: path, languages: { "en-IN": path, "x-default": path } },
  };
}

export default function HindiSectionGradePage({ params, searchParams }: PageProps<"/hindi/[section]/[grade]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Content({ params, searchParams }: PageProps<"/hindi/[section]/[grade]">) {
  const { section, grade } = await params;
  const p = HINDI_PAGES[section];
  if (!p || !isHindiGrade(grade)) notFound();
  const g = HINDI_GRADES[grade];
  return (
    <>
      <PageIntro
        title={`${g.name} Hindi ${p.name.toLowerCase()} worksheets`}
        intro={
          <>
            <span lang="hi" className="font-display text-[1.4rem] font-semibold">
              {p.native}
            </span>{" "}
            · for {g.name} (age {g.ages}).
          </>
        }
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/hindi", label: "Hindi worksheets" },
          { href: `/hindi/${section}`, label: p.name },
        ]}
      />
      <div className="mb-8">
        <HindiGradeLinks base={`/hindi/${section}`} current={grade} />
      </div>
      <Library basePath={`/hindi/${section}/${grade}`} searchParams={searchParams} fixed={{ language: "hi", section: p.section, age: g.age }} />
    </>
  );
}
