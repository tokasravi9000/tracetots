import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { SkillTiles } from "@/components/skills/skill-tiles";
import { WorkbookPages } from "@/components/skills/workbook-card";
import { GradeName } from "@/components/region/regional-text";
import { ButtonLink } from "@/components/ui/button";
import { getSkillSections, getWorkbooks } from "@/lib/skills/queries";

export const metadata: Metadata = {
  title: "Fine motor skills worksheets – cutting, cut and paste, playdough and more",
  description:
    "Free printable fine motor activities for ages 3 to 6: scissor cutting practice, cut and paste, colour within the lines, dot marker pages, playdough mats, lacing cards, paper folding and puzzles.",
  alternates: { canonical: "/skills/fine-motor" },
};

/** What to try at each age (the plan's age mapping). */
const PATH = [
  { age: "3-4", items: ["Snipping and first straight and zigzag cuts", "Colour within thick lines", "Dot marker pages", "Playdough mats"] },
  { age: "4-5", items: ["Cutting waves, spirals and shapes", "Cut and paste sorting", "4 and 6 piece puzzles", "Lacing cards"] },
  { age: "5-6", items: ["Cutting out pictures", "Cut and paste stories in order", "9 piece puzzles", "Paper folding", "Feelings and everyday routines"] },
];

export default function FineMotorHub() {
  return (
    <Container>
      <PageIntro
        title="Fine motor skills"
        intro="Strong, steady little hands make writing easier. Cutting, gluing, stamping, rolling and lacing all build the same muscles. Pick an activity, or follow the path for your child’s age."
        crumbs={[{ href: "/", label: "Home" }, { href: "/worksheets", label: "Worksheets" }]}
      />
      <section aria-labelledby="path" className="mb-10">
        <h2 id="path" className="text-[1.6rem]">
          What to try at each age
        </h2>
        <ol className="mt-3 grid gap-3 md:grid-cols-3">
          {PATH.map((p) => (
            <li key={p.age} className="paper p-5">
              <p className="font-display text-[1.4rem] font-bold">
                <GradeName slug={p.age} fallback={`Age ${p.age.replace("-", "–")}`} />
              </p>
              <p className="text-pencil">Age {p.age.replace("-", "–")}</p>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
                {p.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-3 font-semibold">Use child-safe scissors with an adult watching.</p>
      </section>
      <section aria-labelledby="activities" className="mb-10">
        <h2 id="activities" className="mb-3 text-[1.6rem]">
          Activities
        </h2>
        <Suspense fallback={<div className="h-96" />}>
          <Tiles />
        </Suspense>
      </section>
      <Suspense>
        <Workbooks />
      </Suspense>
    </Container>
  );
}

async function Tiles() {
  return <SkillTiles sections={await getSkillSections()} />;
}

async function Workbooks() {
  const books = (await getWorkbooks()).filter((b) => !b.regions);
  if (!books.length) return null;
  return (
    <section aria-labelledby="workbooks">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="workbooks" className="text-[1.6rem]">
          Workbooks
        </h2>
        <Link href="/workbooks" className="text-crayon font-semibold underline">
          See all workbooks
        </Link>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {books.map((b) => (
          <li key={b.slug}>
            <Link href="/workbooks" className="group block">
              <WorkbookPages w={b} size="sm" />
              <span className="font-display group-hover:text-crayon mt-2 block font-semibold">{b.title}</span>
              <span className="text-pencil text-[0.9rem]">
                {b.pageCount} pages · ages {b.ages}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <ButtonLink href="/workbooks" variant="secondary">
          Workbooks and prices
        </ButtonLink>
      </div>
    </section>
  );
}
