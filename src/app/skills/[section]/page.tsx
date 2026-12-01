import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { Library } from "@/components/sheets/library";
import { SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { GENERATORS, SKILL_SECTIONS } from "@/lib/generators";
import { WorkbookBuy, WorkbookPages } from "@/components/skills/workbook-card";
import { getWorkbooks } from "@/lib/skills/queries";

const gen = (slug: string) => GENERATORS.find((g) => g.section === slug && g.category === "skills");
const isCutting = (slug: string) => ["scissor-cutting", "cut-and-paste", "lacing-cards", "cut-apart-puzzles", "paper-folding"].includes(slug);

export function generateStaticParams() {
  return SKILL_SECTIONS.map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/skills/[section]">): Promise<Metadata> {
  const g = gen((await params).section);
  if (!g) return {};
  return {
    title: `${g.name} worksheets for kids – free printables`,
    description: `${g.description} Free printable sheets for ages 3 to 6, A4 and US Letter.`,
    alternates: { canonical: `/skills/${g.section}` },
  };
}

export default function SkillSectionPage({ params, searchParams }: PageProps<"/skills/[section]">) {
  return (
    <Container>
      <Suspense fallback={<SheetGridSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

/** Which workbook goes with which section. */
const SECTION_WORKBOOK: Record<string, string> = {
  "scissor-cutting": "scissor-skills-workbook",
  "cut-and-paste": "cut-and-paste-workbook",
  "colour-within-lines": "fine-motor-starter-workbook",
  "dot-marker": "fine-motor-starter-workbook",
  "playdough-mats": "fine-motor-starter-workbook",
};

async function SectionWorkbook({ section }: { section: string }) {
  const slug = SECTION_WORKBOOK[section];
  const w = slug ? (await getWorkbooks()).find((b) => b.slug === slug) : null;
  if (!w)
    return (
      <p className="mb-6">
        Want them in order?{" "}
        <Link href="/workbooks" className="text-crayon font-semibold underline">
          See the workbooks
        </Link>
        .
      </p>
    );
  return (
    <aside className="paper mb-8 grid gap-4 p-4 sm:grid-cols-[14rem_1fr] sm:items-center">
      <WorkbookPages w={w} size="sm" />
      <div className="flex flex-col gap-2">
        <p className="font-display text-[1.3rem] font-bold">{w.title}</p>
        <p className="text-pencil">
          {w.description} {w.pageCount} pages · included in Premium.
        </p>
        <Suspense fallback={<div className="h-24" />}>
          <WorkbookBuy w={w} />
        </Suspense>
      </div>
    </aside>
  );
}

async function Content({ params, searchParams }: PageProps<"/skills/[section]">) {
  const { section } = await params;
  const g = gen(section);
  if (!g) notFound();
  return (
    <>
      <PageIntro
        title={g.name}
        intro={
          <>
            <p>{g.description}</p>
            {isCutting(section) ? <p className="text-ink mt-2 font-semibold">Use child-safe scissors with an adult watching. Print one-sided.</p> : null}
          </>
        }
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/skills/fine-motor", label: "Fine motor skills" },
        ]}
      />
      <Suspense>
        <SectionWorkbook section={section} />
      </Suspense>
      <Library basePath={`/skills/${section}`} searchParams={searchParams} fixed={{ category: "skills", section }} />
    </>
  );
}
