import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { CountingMaker } from "@/components/makers/counting-maker";
import { andika } from "@/lib/fonts";
import { Suspense } from "react";
import { QuotaNote } from "@/components/makers/quota-note";

export const metadata: Metadata = {
  title: "Counting sheet maker",
  description:
    "Make a free counting worksheet: choose numbers 1–5, 1–10 or 1–20 and pictures like apples, stars or animals. Live preview.",
  alternates: { canonical: "/make/counting" },
};

export default function CountingPage() {
  return (
    <>
      <PageIntro
        title="Make a counting sheet"
        intro="Pick the numbers and the pictures. Your child counts each group and writes how many."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <div className={andika.className} hidden aria-hidden="true" />
      <Suspense fallback={<div className="mb-6 h-10" />}>
        <QuotaNote kind="COUNTING" />
      </Suspense>
      <CountingMaker fontFamily={andika.style.fontFamily} />
    </>
  );
}
