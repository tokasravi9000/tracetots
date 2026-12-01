import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { NameMakerTabs } from "@/components/makers/name-maker-tabs";
import { andika } from "@/lib/fonts";
import { Suspense } from "react";
import { QuotaNote } from "@/components/makers/quota-note";

export const metadata: Metadata = {
  title: "Name tracing sheet maker",
  description:
    "Type your child’s first name (in English or Hindi) and print a free name tracing worksheet. Live preview, A4 or US Letter.",
  alternates: { canonical: "/make/name-tracing" },
};

export default function NameTracingPage() {
  return (
    <>
      <PageIntro
        title="Make a name tracing sheet"
        intro="Type your child’s first name and watch the sheet change. Download it as a PDF and print."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <div className={andika.className} hidden aria-hidden="true" />
      <Suspense fallback={<div className="mb-6 h-10" />}>
        <QuotaNote kind="NAME_TRACING" />
      </Suspense>
      <Suspense fallback={<div className="h-[60vh]" />}>
        <NameMakerTabs fontFamily={andika.style.fontFamily} />
      </Suspense>
    </>
  );
}
