import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { DrawingSvg } from "@/components/drawings/drawing-svg";
import { GradeName, Sp } from "@/components/region/regional-text";
import { WorkbookPages } from "@/components/skills/workbook-card";
import { DIFFICULTY_NAME, THEME_NAME, getPublicDrawings } from "@/lib/drawings/queries";
import { getWorkbooks } from "@/lib/skills/queries";

export const metadata: Metadata = {
  title: "How to Draw for Kids – Easy Step by Step Drawing Printables",
  description:
    "Easy drawing for kids, step by step: animals, nature, things and seasonal pictures built from circles, ovals and triangles. Free printable how to draw worksheets for kindergarten and preschool, A4 and US Letter.",
  alternates: { canonical: "/how-to-draw" },
};

const AGES = ["3-4", "4-5", "5-6"];

export default function HowToDrawHub({ searchParams }: PageProps<"/how-to-draw">) {
  return (
    <Container>
      <PageIntro
        title="How to Draw"
        intro="Step-by-step drawing pages for little artists. Every picture starts with a shape your child already knows, and each step adds just one or two new lines."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <Suspense fallback={<div className="h-[40rem]" />}>
        <Browse searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={active ? "true" : undefined} className="border-edge aria-[current=true]:border-crayon aria-[current=true]:bg-tint-tracing aria-[current=true]:text-crayon min-h-10 rounded-full border-2 px-3 py-1.5 font-semibold">
      {children}
    </Link>
  );
}

async function Browse({ searchParams }: Pick<PageProps<"/how-to-draw">, "searchParams">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [theme, level, age] = [one("theme"), one("level"), one("age")];
  const all = await getPublicDrawings();
  const shown = all.filter((d) => (!theme || d.theme === theme) && (!level || d.difficulty === level) && (!age || d.ageGroups.includes(age)));
  const href = (k: string, v: string) => {
    const q = new URLSearchParams({ ...(theme ? { theme } : {}), ...(level ? { level } : {}), ...(age ? { age } : {}) });
    if (v) q.set(k, v);
    else q.delete(k);
    const s = q.toString();
    return `/how-to-draw${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <nav aria-label="Filter drawings" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-semibold">Theme</span>
          <Chip href={href("theme", "")} active={!theme}>All</Chip>
          {Object.entries(THEME_NAME).map(([k, v]) => (
            <Chip key={k} href={href("theme", k)} active={theme === k}>{v}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-semibold">Level</span>
          <Chip href={href("level", "")} active={!level}>All</Chip>
          {Object.entries(DIFFICULTY_NAME).map(([k, v]) => (
            <Chip key={k} href={href("level", k)} active={level === k}>{v}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-semibold">Age</span>
          <Chip href={href("age", "")} active={!age}>All</Chip>
          {AGES.map((a) => (
            <Chip key={a} href={href("age", a)} active={age === a}>
              <GradeName slug={a} fallback={`Age ${a.replace("-", "–")}`} />
            </Chip>
          ))}
        </div>
      </nav>
      {shown.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((d) => (
            <li key={d.slug}>
              <Link href={`/how-to-draw/${d.slug}`} className="paper hover:border-crayon group flex h-full flex-col items-center gap-2 p-4 text-center">
                <DrawingSvg d={d} className="aspect-square w-full p-2" />
                <span className="font-display group-hover:text-crayon text-[1.1rem] font-semibold">
                  <Sp>{d.title.gb}</Sp>
                </span>
                <span className="text-pencil text-[0.9rem]">
                  {d.steps.length} steps · {d.sheets.length} sheets
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-pencil mt-8">{all.length ? "No drawings match. Try another filter." : "New drawings are on their way. Check back soon!"}</p>
      )}
      <DrawingBooks />
    </>
  );
}

async function DrawingBooks() {
  const books = (await getWorkbooks()).filter((b) => b.kind === "drawing" && !b.season);
  if (!books.length) return null;
  return (
    <section aria-labelledby="draw-books" className="mt-12">
      <h2 id="draw-books" className="mb-3 text-[1.6rem]">Drawing workbooks</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {books.map((b) => (
          <li key={b.slug}>
            <Link href="/workbooks" className="group block">
              <WorkbookPages w={b} size="sm" />
              <span className="font-display group-hover:text-crayon mt-2 block font-semibold">{b.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
