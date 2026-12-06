import Link from "next/link";
import { Container, PageIntro, type Crumb } from "@/components/layout/page-intro";
import { MathsSamples, type Sample } from "./maths-samples";
import { MathsRelated } from "./maths-links";
import type { MathsTopic } from "@/config/maths-pages";
import type { Grade } from "@/lib/maths/generate";
import { jsonLdHtml } from "@/lib/maths/seo";

/** Shared body of the maths topic and class pages. */
export function MathsLanding(p: {
  h1: string;
  crumbs: Crumb[];
  paragraphs: string[];
  samples: Sample[];
  makeHref: string;
  topic?: MathsTopic;
  grade?: Grade;
  jsonLd: unknown[];
}) {
  const [lead, ...rest] = p.paragraphs;
  return (
    <Container>
      {p.jsonLd.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(d)} />
      ))}
      <PageIntro title={p.h1} intro={<p>{lead}</p>} crumbs={p.crumbs} />
      <p className="mb-8">
        <Link href={p.makeHref} className="inline-flex min-h-11 items-center rounded-lg bg-crayon px-5 font-display font-semibold text-white hover:bg-crayon-dark">
          Make your own sheet
        </Link>
      </p>
      <section aria-labelledby="samples" className="mb-10">
        <h2 id="samples" className="mb-4 text-[1.4rem]">Sample sheets</h2>
        <MathsSamples samples={p.samples} />
      </section>
      <section aria-labelledby="about" className="mb-10 max-w-2xl">
        <h2 id="about" className="mb-3 text-[1.4rem]">About these worksheets</h2>
        <div className="text-pencil flex flex-col gap-3 text-[1.05rem]">
          {rest.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      </section>
      <div className="mb-12">
        <MathsRelated topic={p.topic} grade={p.grade} />
      </div>
    </Container>
  );
}
