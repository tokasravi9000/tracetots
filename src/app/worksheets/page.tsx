import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";

export const metadata: Metadata = {
  title: "All worksheets",
  description:
    "Browse free printable worksheets for ages 3 to 6: letter tracing, drawing and colouring, counting and maths.",
  alternates: { canonical: "/worksheets" },
};

export default function WorksheetsPage({ searchParams }: PageProps<"/worksheets">) {
  return (
    <Container>
      <PageIntro
        title="All worksheets"
        intro="Filter by age, activity or skill. Every sheet prints on A4 or US Letter."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <Suspense fallback={<SheetGridSkeleton />}>
        <Library basePath="/worksheets" searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
