import Image from "next/image";
import Link from "next/link";
import { Sp } from "@/components/region/regional-text";
import { ButtonLink } from "@/components/ui/button";
import { topicName } from "@/config/parent-corner";
import type { ArticleCard } from "@/lib/articles/queries";

export const formatArticleDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Cover, topic, title, summary and reading time. `large` for the featured article. */
export function ArticleCardView({ a, large = false, priority = false }: { a: ArticleCard; large?: boolean; priority?: boolean }) {
  const lang = a.language !== "en" ? a.language : undefined;
  return (
    <Link href={`/parents/${a.slug}`} className={`group paper flex h-full flex-col overflow-hidden ${large ? "md:grid md:grid-cols-[1.25fr_1fr]" : ""}`}>
      <div className="bg-tint-tracing relative aspect-[16/9] w-full overflow-hidden">
        {a.coverUrl ? (
          <Image
            src={a.coverUrl}
            alt={a.coverAlt}
            fill
            unoptimized
            preload={priority}
            sizes={large ? "(min-width: 768px) 60vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
            className="object-cover transition-transform group-hover:scale-[1.02] motion-reduce:transition-none"
          />
        ) : (
          <span aria-hidden="true" className="font-display text-crayon/30 absolute inset-0 grid place-items-center text-6xl font-bold">
            Aa
          </span>
        )}
      </div>
      <div className={`flex flex-1 flex-col gap-2 p-4 ${large ? "sm:p-6 md:justify-center" : ""}`}>
        <span className="text-crayon text-[0.9rem] font-semibold">
          <Sp>{topicName(a.topic)}</Sp>
        </span>
        <span lang={lang} className={`font-display group-hover:text-crayon leading-snug font-semibold group-hover:underline group-hover:underline-offset-2 ${large ? "text-[1.6rem] sm:text-[1.9rem]" : "text-[1.2rem]"}`}>
          {lang ? a.title : <Sp>{a.title}</Sp>}
        </span>
        <span lang={lang} className="text-pencil leading-snug">
          {lang ? a.excerpt : <Sp>{a.excerpt}</Sp>}
        </span>
        <span className="text-pencil mt-auto pt-1 text-[0.9rem]">
          {formatArticleDate(a.publishedAt)} · {a.readMinutes} min read
        </span>
      </div>
    </Link>
  );
}

export function ArticleGrid({ articles, priorityCount = 0 }: { articles: ArticleCard[]; priorityCount?: number }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((a, i) => (
        <li key={a.id} className="flex">
          <ArticleCardView a={a} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

const chip =
  "border-edge bg-sheet hover:border-crayon aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon inline-flex min-h-11 items-center rounded-full border-2 px-4 font-semibold";

/** "All · Tips for parents · Learning to write …" links. Topics without live articles are hidden. */
export function TopicChips({ current, topics }: { current?: string; topics: { key: string; name: string }[] }) {
  return (
    <nav aria-label="Topics" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href="/parents" aria-current={!current ? "page" : undefined} className={chip}>
            All
          </Link>
        </li>
        {topics.map((t) => (
          <li key={t.key}>
            <Link href={`/parents/topic/${t.key}`} aria-current={current === t.key ? "page" : undefined} className={chip}>
              <Sp>{t.name}</Sp>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Empty state while there are no live articles. */
export function ComingSoon() {
  return (
    <div className="paper flex flex-col items-start gap-4 p-8">
      <p className="font-display text-xl font-semibold">The first articles are on their way.</p>
      <p className="text-pencil">Meanwhile, every worksheet is free to print.</p>
      <ButtonLink href="/worksheets">Browse worksheets</ButtonLink>
    </div>
  );
}
