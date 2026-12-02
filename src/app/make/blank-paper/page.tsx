import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { BlankPaperMaker } from "@/components/makers/blank-paper-maker";
import { andika } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Blank handwriting paper generator",
  description:
    "Make free printable handwriting paper for kids: choose the line size, dashed middle line, picture box, line colour and A4 or US Letter. No sign-up needed.",
  alternates: { canonical: "/make/blank-paper" },
};

export default function BlankPaperPage() {
  return (
    <>
      <PageIntro
        title="Blank handwriting paper"
        intro="Choose the line size and style, see it change, then print. Free for everyone, no account needed."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <div className={andika.className} hidden aria-hidden="true" />
      <BlankPaperMaker fontFamily={andika.style.fontFamily} />
    </>
  );
}
