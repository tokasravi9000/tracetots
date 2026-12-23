import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { FestivalPictures, festivalPath } from "@/components/festivals/festival-parts";
import { Sp } from "@/components/region/regional-text";
import { FESTIVALS } from "@/config/festivals";
import { getFestivalCounts } from "@/lib/festivals/queries";

export const metadata: Metadata = {
  title: "Festival and holiday worksheets",
  description:
    "Free printable festival and holiday worksheets for ages 3 to 6: Christmas tracing, colouring pages, counting and puzzles.",
  alternates: { canonical: "/festivals" },
};

export default function FestivalsPage() {
  return (
    <Container className="pb-12">
      <PageIntro
        title="Festival worksheets"
        intro="Tracing, colouring, counting and puzzles for the festivals and holidays children look forward to."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FESTIVALS.map((f) => (
          <li key={f.slug}>
            <Link href={festivalPath(f)} className="paper hover:border-crayon group flex h-full flex-col gap-3 p-5">
              <FestivalPictures festival={f} size={48} />
              <span className="font-display group-hover:text-crayon text-[1.3rem] font-semibold">{f.h1}</span>
              <span className="text-pencil">
                <Sp>{f.home.text}</Sp>{" "}
                <Suspense>
                  <Count slug={f.slug} />
                </Suspense>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}

async function Count({ slug }: { slug: string }) {
  const n = (await getFestivalCounts())[slug]?.total ?? 0;
  return n ? <>{n.toLocaleString("en-GB")} sheets.</> : <>Coming soon.</>;
}
