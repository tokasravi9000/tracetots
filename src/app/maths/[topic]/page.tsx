import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MathsLanding } from "@/components/maths/maths-landing";
import { makerHref } from "@/components/maths/maths-samples";
import { MATHS_TOPICS, findTopic, gradeName, mathsPageText, topicAudience } from "@/config/maths-pages";
import { OPERATION_INFO } from "@/lib/maths/generate";
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/maths/seo";

export function generateStaticParams() {
  return MATHS_TOPICS.map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/maths/[topic]">): Promise<Metadata> {
  const t = findTopic((await params).topic);
  if (!t) return {};
  return { title: { absolute: t.title }, description: t.description, alternates: { canonical: `/maths/${t.slug}` } };
}

export default async function MathsTopicPage({ params }: PageProps<"/maths/[topic]">) {
  const t = findTopic((await params).topic);
  if (!t) notFound();
  const path = `/maths/${t.slug}`;
  const samples = t.samples.map(([level, seed, words, tables]) => ({ op: t.op, level, seed, words, tables }));
  const { grades, ages } = topicAudience(t);
  return (
    <MathsLanding
      h1={t.h1}
      crumbs={[
        { href: "/", label: "Home" },
        { href: "/maths", label: "Maths worksheets" },
      ]}
      paragraphs={mathsPageText(t)}
      samples={samples}
      makeHref={makerHref(samples[0]!)}
      topic={t}
      jsonLd={[
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Maths worksheets", path: "/maths" },
          { name: t.h1, path },
        ]),
        learningResourceJsonLd({
          name: t.h1,
          description: t.description,
          path,
          levels: grades.map(gradeName),
          ages,
          teaches: [OPERATION_INFO[t.op].name],
        }),
      ]}
    />
  );
}
