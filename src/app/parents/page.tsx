import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { ArticleCardView, ArticleGrid, ComingSoon, TopicChips } from "@/components/articles/article-card";
import { ARTICLE_TOPICS, PARENT_CORNER } from "@/config/parent-corner";
import { getArticles } from "@/lib/articles/queries";
import { regionLanguages } from "@/lib/region";
import { getRegion } from "@/lib/region/server";

export const metadata: Metadata = {
  title: "Parent Corner – tips and activity ideas for ages 3 to 6",
  description:
    "Practical ideas for helping your 3 to 6 year old learn at home: pencil grip, tracing, early maths, cutting skills and getting ready for school, with free printable worksheets.",
  alternates: { canonical: "/parents" },
};

export default function ParentCornerPage() {
  return (
    <Container>
      <PageIntro title={PARENT_CORNER.name} intro={PARENT_CORNER.intro} crumbs={[{ href: "/", label: "Home" }]} />
      <Suspense fallback={<div className="h-[40rem]" />}>
        <List />
      </Suspense>
    </Container>
  );
}

/** Articles for the visitor (Hindi ones only in India), newest first; the newest is featured. */
async function List() {
  const languages = regionLanguages((await getRegion()).code);
  const articles = await getArticles({ languages });
  if (!articles.length) return <ComingSoon />;
  const [first, ...rest] = articles;
  const topics = ARTICLE_TOPICS.filter((t) => articles.some((a) => a.topic === t.key));
  return (
    <div className="flex flex-col gap-8">
      {topics.length > 1 ? <TopicChips topics={topics} /> : null}
      <ArticleCardView a={first!} large priority />
      {rest.length ? <ArticleGrid articles={rest} /> : null}
    </div>
  );
}
