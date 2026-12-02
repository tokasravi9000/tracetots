import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { ArticleGrid, ComingSoon, TopicChips } from "@/components/articles/article-card";
import { ARTICLE_TOPICS, PARENT_CORNER } from "@/config/parent-corner";
import { getArticles } from "@/lib/articles/queries";
import { regionLanguages } from "@/lib/region";
import { getRegion } from "@/lib/region/server";

const topicOf = (key: string) => ARTICLE_TOPICS.find((t) => t.key === key);

export function generateStaticParams() {
  return ARTICLE_TOPICS.map((t) => ({ topic: t.key }));
}

export async function generateMetadata({ params }: PageProps<"/parents/topic/[topic]">): Promise<Metadata> {
  const t = topicOf((await params).topic);
  if (!t) return {};
  return {
    title: `${t.name} – Parent Corner`,
    description: `${t.intro} Articles for parents of 3 to 6 year olds, with free printable worksheets.`,
    alternates: { canonical: `/parents/topic/${t.key}` },
  };
}

export default function TopicPage({ params }: PageProps<"/parents/topic/[topic]">) {
  return (
    <Container>
      <Suspense fallback={<div className="h-[40rem]" />}>
        <Content params={params} />
      </Suspense>
    </Container>
  );
}

async function Content({ params }: Pick<PageProps<"/parents/topic/[topic]">, "params">) {
  const t = topicOf((await params).topic);
  if (!t) notFound();
  const languages = regionLanguages((await getRegion()).code);
  const [articles, all] = await Promise.all([getArticles({ topic: t.key, languages }), getArticles({ languages })]);
  const topics = ARTICLE_TOPICS.filter((x) => all.some((a) => a.topic === x.key));
  return (
    <>
      <PageIntro
        title={t.name}
        intro={t.intro}
        crumbs={[
          { href: "/", label: "Home" },
          { href: PARENT_CORNER.path, label: PARENT_CORNER.name },
        ]}
      />
      <div className="flex flex-col gap-8">
        {topics.length ? <TopicChips topics={topics} current={t.key} /> : null}
        {articles.length ? <ArticleGrid articles={articles} priorityCount={3} /> : <ComingSoon />}
      </div>
    </>
  );
}
