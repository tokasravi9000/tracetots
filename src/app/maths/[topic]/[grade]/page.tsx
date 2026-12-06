import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MathsLanding } from "@/components/maths/maths-landing";
import { makerHref } from "@/components/maths/maths-samples";
import { AGES, MATHS_TOPICS, findTopic, gradeName, gradePageMeta, gradeSamples, mathsPageText } from "@/config/maths-pages";
import { OPERATION_INFO, levelForGrade, type Grade } from "@/lib/maths/generate";
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/maths/seo";

export function generateStaticParams() {
  return MATHS_TOPICS.flatMap((t) => t.grades.map((grade) => ({ topic: t.slug, grade })));
}

async function resolve(params: PageProps<"/maths/[topic]/[grade]">["params"]) {
  const { topic, grade } = await params;
  const t = findTopic(topic);
  return t && (t.grades as string[]).includes(grade) ? { t, grade: grade as Grade } : null;
}

export async function generateMetadata({ params }: PageProps<"/maths/[topic]/[grade]">): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  const m = gradePageMeta(r.t, r.grade);
  return { title: { absolute: m.title }, description: m.description, alternates: { canonical: `/maths/${r.t.slug}/${r.grade}` } };
}

export default async function MathsGradePage({ params }: PageProps<"/maths/[topic]/[grade]">) {
  const r = await resolve(params);
  if (!r) notFound();
  const { t, grade } = r;
  const m = gradePageMeta(t, grade);
  const path = `/maths/${t.slug}/${grade}`;
  const samples = gradeSamples(t, grade).map((s) => ({ op: t.op, ...s }));
  const top = levelForGrade(t.op, grade)!;
  return (
    <MathsLanding
      h1={m.h1}
      crumbs={[
        { href: "/", label: "Home" },
        { href: "/maths", label: "Maths worksheets" },
        { href: `/maths/${t.slug}`, label: t.h1 },
      ]}
      paragraphs={mathsPageText(t, grade)}
      samples={samples}
      makeHref={makerHref({ op: t.op, level: top, seed: samples[0]!.seed })}
      topic={t}
      grade={grade}
      jsonLd={[
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Maths worksheets", path: "/maths" },
          { name: t.h1, path: `/maths/${t.slug}` },
          { name: gradeName(grade), path },
        ]),
        learningResourceJsonLd({
          name: m.h1,
          description: m.description,
          path,
          levels: [gradeName(grade)],
          ages: AGES[grade],
          teaches: [OPERATION_INFO[t.op].name],
        }),
      ]}
    />
  );
}
