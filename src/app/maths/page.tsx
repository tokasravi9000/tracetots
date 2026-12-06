import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { MathsSamples } from "@/components/maths/maths-samples";
import { MATHS_INDEX, MATHS_TOPICS, AGES } from "@/config/maths-pages";
import { GRADES, OPERATION_INFO } from "@/lib/maths/generate";
import { breadcrumbJsonLd, jsonLdHtml, learningResourceJsonLd } from "@/lib/maths/seo";

export const metadata: Metadata = {
  title: { absolute: MATHS_INDEX.title },
  description: MATHS_INDEX.description,
  alternates: { canonical: "/maths" },
};

const card = "block h-full rounded-lg border border-edge bg-sheet p-4 hover:border-crayon";

export default function MathsIndexPage() {
  const [lead, ...rest] = MATHS_INDEX.paragraphs;
  const jsonLd = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Maths worksheets", path: "/maths" },
    ]),
    learningResourceJsonLd({
      name: MATHS_INDEX.h1,
      description: MATHS_INDEX.description,
      path: "/maths",
      levels: GRADES.map((g) => g.name),
      ages: [3, 11],
      teaches: ["Addition", "Subtraction", "Multiplication", "Division"],
    }),
  ];
  return (
    <Container>
      {jsonLd.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(d)} />
      ))}
      <PageIntro title={MATHS_INDEX.h1} intro={<p>{lead}</p>} crumbs={[{ href: "/", label: "Home" }]} />
      <p className="mb-8">
        <Link href="/make/maths" className="inline-flex min-h-11 items-center rounded-lg bg-crayon px-5 font-display font-semibold text-white hover:bg-crayon-dark">
          Make your own sheet
        </Link>
      </p>
      <section aria-labelledby="topics" className="mb-10">
        <h2 id="topics" className="mb-4 text-[1.4rem]">By topic</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MATHS_TOPICS.map((t) => (
            <li key={t.slug}>
              <Link href={`/maths/${t.slug}`} className={card}>
                <span className="font-display text-[1.15rem] font-semibold">{t.h1}</span>
                <span className="text-pencil mt-1 block">{t.description.split(":")[0]}.</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="classes" className="mb-10">
        <h2 id="classes" className="mb-4 text-[1.4rem]">By class</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GRADES.map((g) => (
            <li key={g.slug} className={card}>
              <span className="font-display text-[1.15rem] font-semibold">{g.name}</span>
              <span className="text-pencil block">Age {AGES[g.slug][0]}–{AGES[g.slug][1]}</span>
              <ul className="mt-2 flex flex-col gap-1">
                {MATHS_TOPICS.filter((t) => t.grades.includes(g.slug)).map((t) => (
                  <li key={t.slug}>
                    <Link href={`/maths/${t.slug}/${g.slug}`} className="text-crayon underline underline-offset-2">
                      {OPERATION_INFO[t.op].name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={`/make/maths?op=mixed&grade=${g.slug}`} className="text-crayon underline underline-offset-2">
                    Mixed sheet
                  </Link>
                </li>
              </ul>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="samples" className="mb-10">
        <h2 id="samples" className="mb-4 text-[1.4rem]">Sample sheets</h2>
        <MathsSamples
          samples={[
            { op: "add", level: 2, seed: 7 },
            { op: "multiply", level: 3, seed: 8 },
            { op: "divide", level: 5, seed: 9 },
          ]}
        />
      </section>
      <section aria-labelledby="about" className="mb-12 max-w-2xl">
        <h2 id="about" className="mb-3 text-[1.4rem]">About these worksheets</h2>
        <div className="text-pencil flex flex-col gap-3 text-[1.05rem]">
          {rest.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      </section>
    </Container>
  );
}
