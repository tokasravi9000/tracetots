import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/page-intro";
import { ArticleBody } from "@/components/articles/article-body";
import { ArticleGrid, formatArticleDate } from "@/components/articles/article-card";
import { Sp } from "@/components/region/regional-text";
import { ButtonLink } from "@/components/ui/button";
import { PARENT_CORNER, topicName } from "@/config/parent-corner";
import { getArticle, getArticles, getLiveArticleSlugs } from "@/lib/articles/queries";
import { regionLanguages } from "@/lib/region";
import { seoDescriptionFor, seoTitleFor } from "@/lib/articles/seo";
import { getRegion } from "@/lib/region/server";

const base = process.env.APP_URL ?? "http://localhost:3000";

export async function generateStaticParams() {
  const rows = await getLiveArticleSlugs();
  // At least one param is needed to build; an unknown slug renders "not found".
  return rows.length ? rows.map((r) => ({ slug: r.slug })) : [{ slug: "welcome" }];
}

export async function generateMetadata({ params }: PageProps<"/parents/[slug]">): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a) return {};
  return {
    title: { absolute: seoTitleFor(a) },
    description: seoDescriptionFor(a),
    alternates: { canonical: `/parents/${a.slug}` },
    openGraph: {
      type: "article",
      title: seoTitleFor(a),
      description: seoDescriptionFor(a),
      publishedTime: a.publishedAt.toISOString(),
      modifiedTime: a.updatedAt.toISOString(),
      ...(a.coverUrl ? { images: [{ url: a.coverUrl, alt: a.coverAlt }] } : {}),
    },
  };
}

export default function ArticlePage({ params }: PageProps<"/parents/[slug]">) {
  return (
    <Container>
      <Suspense fallback={<div className="h-[60rem]" />}>
        <Content params={params} />
      </Suspense>
    </Container>
  );
}

async function Content({ params }: Pick<PageProps<"/parents/[slug]">, "params">) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  const lang = a.language !== "en" ? a.language : undefined;
  const updated = a.updatedAt.getTime() - a.publishedAt.getTime() > 86_400_000;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: seoDescriptionFor(a),
      ...(a.focusKeywords.length ? { keywords: a.focusKeywords.join(", ") } : {}),
      inLanguage: a.language,
      datePublished: a.publishedAt.toISOString(),
      dateModified: a.updatedAt.toISOString(),
      author: { "@type": "Organization", name: a.authorName, url: base },
      publisher: { "@type": "Organization", name: "TraceTots", url: base },
      mainEntityOfPage: `${base}/parents/${a.slug}`,
      ...(a.coverUrl ? { image: `${base}${a.coverUrl}` } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
        { "@type": "ListItem", position: 2, name: PARENT_CORNER.name, item: `${base}${PARENT_CORNER.path}` },
        { "@type": "ListItem", position: 3, name: a.title, item: `${base}/parents/${a.slug}` },
      ],
    },
  ];

  return (
    <>
      <article className="mx-auto max-w-3xl pt-8 sm:pt-12">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <nav aria-label="Breadcrumb" className="text-pencil mb-4 text-[0.95rem]">
          <ol className="flex flex-wrap gap-1.5">
            <li className="after:ml-1.5 after:content-['/']">
              <Link href="/" className="hover:text-crayon hover:underline">Home</Link>
            </li>
            <li className="after:ml-1.5 after:content-['/']">
              <Link href={PARENT_CORNER.path} className="hover:text-crayon hover:underline">{PARENT_CORNER.name}</Link>
            </li>
            <li>
              <Link href={`/parents/topic/${a.topic}`} className="hover:text-crayon hover:underline">
                <Sp>{topicName(a.topic)}</Sp>
              </Link>
            </li>
          </ol>
        </nav>
        <h1 lang={lang} className="text-[2rem] leading-[1.3] sm:text-[2.6rem]">
          {lang ? a.title : <Sp>{a.title}</Sp>}
        </h1>
        <p lang={lang} className="text-pencil mt-3 text-[1.2rem] leading-snug">
          {lang ? a.excerpt : <Sp>{a.excerpt}</Sp>}
        </p>
        <p className="text-pencil mt-4 text-[0.95rem]">
          By {a.authorName} · <time dateTime={a.publishedAt.toISOString()}>{formatArticleDate(a.publishedAt)}</time> · {a.readMinutes} min read
          {updated ? (
            <>
              {" · "}Updated <time dateTime={a.updatedAt.toISOString()}>{formatArticleDate(a.updatedAt)}</time>
            </>
          ) : null}
        </p>
        {a.coverUrl ? (
          <div className="border-edge bg-tint-tracing relative mt-6 aspect-[16/9] overflow-hidden rounded-lg border">
            <Image src={a.coverUrl} alt={a.coverAlt} fill unoptimized preload sizes="(min-width: 768px) 48rem, 100vw" className="object-cover" />
          </div>
        ) : null}
        <div className="mt-6">
          <ArticleBody body={a.body} lang={lang} />
        </div>
        <aside className="paper mt-12 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-[1.2rem] font-semibold">Ready to practise? Every worksheet prints free on A4 or US Letter.</p>
          <ButtonLink href="/worksheets" className="shrink-0">Browse worksheets</ButtonLink>
        </aside>
      </article>
      <Suspense>
        <KeepReading slug={a.slug} topic={a.topic} />
      </Suspense>
    </>
  );
}

/** Same topic first, then the newest others (Hindi ones only for visitors in India). */
async function KeepReading({ slug, topic }: { slug: string; topic: string }) {
  const languages = regionLanguages((await getRegion()).code);
  const [same, latest] = await Promise.all([getArticles({ topic, languages, limit: 3, skip: slug }), getArticles({ languages, limit: 6, skip: slug })]);
  const more = [...same, ...latest.filter((x) => !same.some((s) => s.id === x.id))].slice(0, 3);
  if (!more.length) return null;
  return (
    <section aria-labelledby="keep-reading" className="mt-16">
      <h2 id="keep-reading" className="text-[1.7rem]">Keep reading</h2>
      <div className="mt-5">
        <ArticleGrid articles={more} />
      </div>
    </section>
  );
}
