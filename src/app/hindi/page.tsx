import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { HindiGradeLinks, HindiTypeCards } from "@/components/hindi/hindi-nav";
import { getSectionCounts } from "@/lib/worksheets/queries";
import { HINDI_HUB } from "@/config/hindi-seo";

export const metadata: Metadata = {
  title: { absolute: HINDI_HUB.title },
  description: HINDI_HUB.description,
  alternates: { canonical: "/hindi", languages: { "en-IN": "/hindi", "x-default": "/hindi" } },
  keywords: ["hindi worksheets", "hindi varnamala worksheet", "हिंदी वर्कशीट", "LKG hindi worksheet", "UKG hindi worksheet", "nursery hindi worksheet"],
};

/** Hindi hub: browse by type and by class, then every Hindi sheet with filters. */
export default function HindiPage({ searchParams }: PageProps<"/hindi">) {
  return (
    <Container>
      <PageIntro
        title="Hindi worksheets"
        intro={
          <>
            <span lang="hi" className="font-display text-[1.4rem] font-semibold">
              हिंदी वर्कशीट
            </span>
            <br />
            Swar, vyanjan, अ से अनार, matra, barakhadi, Hindi numbers and words for Nursery, LKG and UKG. Correct Devanagari on every sheet; A4 or US Letter.
          </>
        }
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/worksheets", label: "Worksheets" },
        ]}
      />
      <section aria-labelledby="by-class" className="mb-8">
        <h2 id="by-class" className="mb-3 text-[1.5rem]">By class</h2>
        <HindiGradeLinks />
      </section>
      <section aria-labelledby="by-type" className="mb-10">
        <h2 id="by-type" className="mb-3 text-[1.5rem]">By type</h2>
        <Suspense fallback={<div className="h-40" />}>
          <TypeCards />
        </Suspense>
      </section>
      <h2 className="mb-4 text-[1.5rem]">All Hindi sheets</h2>
      <Suspense fallback={<SheetGridSkeleton />}>
        <Library basePath="/hindi" searchParams={searchParams} fixed={{ language: "hi" }} />
      </Suspense>
    </Container>
  );
}

async function TypeCards() {
  const { sections } = await getSectionCounts();
  return <HindiTypeCards counts={sections} />;
}
