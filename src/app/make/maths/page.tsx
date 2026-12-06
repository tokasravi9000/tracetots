import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { MathsMaker } from "@/components/makers/maths-maker";
import { QuotaNote } from "@/components/makers/quota-note";
import { andika } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Maths worksheet maker: addition, subtraction, multiplication, division",
  description:
    "Make free printable maths worksheets from Nursery to Class 5: addition, subtraction, times tables and division, with word problems and an answer key. Live preview, A4 PDF.",
  alternates: { canonical: "/make/maths" },
};

export default function MathsMakerPage() {
  return (
    <>
      <PageIntro
        title="Make a maths sheet"
        intro={
          <p>
            Pick the operation and level, from picture sums for Nursery to long division for Class 5. Every sheet comes with an
            answer key on the next page. <Link href="/maths" className="text-crayon font-semibold underline">Browse maths worksheets by class</Link>.
          </p>
        }
        crumbs={[{ href: "/", label: "Home" }, { href: "/maths", label: "Maths worksheets" }]}
      />
      <div className={andika.className} hidden aria-hidden="true" />
      <Suspense fallback={<div className="mb-6 h-10" />}>
        <QuotaNote kind="MATHS" />
      </Suspense>
      <Suspense fallback={<div className="paper aspect-[210/297] max-w-xl" />}>
        <MathsMaker fontFamily={andika.style.fontFamily} />
      </Suspense>
    </>
  );
}
