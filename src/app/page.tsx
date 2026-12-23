import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/layout/page-intro";
import { NameDemo } from "@/components/home/name-demo";
import { BrowseByActivity, BrowseByAge } from "@/components/home/browse";
import { TracedNumber } from "@/components/home/traced-number";
import { FaqList } from "@/components/home/faq-list";
import { SheetGrid, SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { andika } from "@/lib/fonts";
import { regionAlternates, regionLanguages, showsHindi } from "@/lib/region";
import { getRegion } from "@/lib/region/server";
import { getArticles } from "@/lib/articles/queries";
import { ArticleGrid } from "@/components/articles/article-card";
import { SkillTiles } from "@/components/skills/skill-tiles";
import { WorkbookPages } from "@/components/skills/workbook-card";
import { getSkillSections, getWorkbooks } from "@/lib/skills/queries";
import { getPublicDrawings } from "@/lib/drawings/queries";
import { DrawingSvg } from "@/components/drawings/drawing-svg";
import { GradeName, Sp } from "@/components/region/regional-text";
import { getBrowseSummary, getNewToday, getPublishedCount, getSectionCounts, getTaxonomy } from "@/lib/worksheets/queries";
import { getFestivalLinks, getShowingFestivals } from "@/lib/festivals/queries";
import { SearchBox } from "@/components/search/search-box";
import { festivalBySlug } from "@/config/festivals";
import { FestivalHomeBlock } from "@/components/festivals/festival-parts";

export const metadata: Metadata = {
  title: { absolute: "TraceTots – free printable worksheets for ages 3 to 6" },
  description:
    "Free printable tracing, colouring and counting worksheets for Nursery, LKG and UKG (ages 3–6). Make a name tracing sheet in seconds.",
  alternates: { canonical: "/", languages: regionAlternates() },
};

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>

      {/* Hero: the real product, live. */}
      <section className="border-edge bg-sheet border-b">
        <Container className="grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div>
            <h1 className="text-[2.4rem] leading-[1.4] sm:text-[3.3rem]">
              <span className="ruled ruled-inline">Printable worksheets</span>
              <span className="block">
                for ages <span className="highlight">3 to 6</span>
              </span>
            </h1>
            <p className="text-pencil mt-4 max-w-xl text-[1.15rem]">
              Tracing, <Sp>colouring</Sp> and counting sheets for <GradeName slug="3-4" fallback="Nursery" />,{" "}
              <GradeName slug="4-5" fallback="LKG" /> and <GradeName slug="5-6" fallback="UKG" />. Free to download, ready to
              print at home or school.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/worksheets">Browse worksheets</ButtonLink>
              <ButtonLink href="/make/counting" variant="secondary">
                Make a counting sheet
              </ButtonLink>
            </div>
          </div>
          <div className={andika.className}>
            <NameDemo fontFamily={andika.style.fontFamily} />
          </div>
        </Container>
      </section>

      {/* Search: its own band under the hero, like a search engine's front page. */}
      <section aria-labelledby="find" className="border-edge bg-tint-colouring border-b">
        <Container className="py-10 sm:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <h2 id="find" className="text-[1.9rem] sm:text-[2.4rem]">
              Find the right worksheet
            </h2>
            <p className="text-pencil mt-2 text-[1.1rem]">
              Type a letter, a picture or a skill. Suggestions appear as you type.
            </p>
          </div>
          <div className="mx-auto mt-6 max-w-3xl text-left">
            <Suspense fallback={<SearchBox />}>
              <HomeSearch />
            </Suspense>
          </div>
        </Container>
      </section>

      <Container>
        {/* Festival block (Christmas, …): only while a festival is on and has sheets. */}
        <Suspense>
          <FestivalRows />
        </Suspense>

        <Suspense fallback={<div className="h-96" />}>
          <BrowseSections />
        </Suspense>

        <section aria-labelledby="fine-motor" className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="fine-motor" className="text-[1.8rem]">
              Fine motor skills
            </h2>
            <Link href="/skills/fine-motor" className="text-crayon font-semibold underline underline-offset-2">
              All fine motor activities
            </Link>
          </div>
          <p className="text-pencil mt-1">Cutting, cut and paste, dot markers, playdough mats, lacing and more.</p>
          <div className="mt-5">
            <Suspense fallback={<div className="h-72" />}>
              <SkillsRow />
            </Suspense>
          </div>
        </section>

        <Suspense>
          <HowToDrawRow />
        </Suspense>

        <Suspense>
          <WorkbooksRow />
        </Suspense>

        <Suspense>
          <ParentCornerRow />
        </Suspense>

        <section aria-labelledby="new-today" className="mt-16">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="new-today" className="text-[1.8rem]">
              <span className="highlight">New today</span>
            </h2>
            <Link href="/new" className="text-crayon font-semibold underline underline-offset-2">
              See all new sheets
            </Link>
          </div>
          <div className="mt-5">
            <Suspense fallback={<SheetGridSkeleton count={4} />}>
              <NewToday />
            </Suspense>
          </div>
        </section>

        <section aria-labelledby="makers" className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <h2 id="makers" className="sr-only">
            Make your own sheet
          </h2>
          <MakerCard
            href="/make/name-tracing"
            title="Name tracing sheet"
            text="Type a first name. Get a sheet with their name to trace, with start dots and lines to write on."
            cta="Make name sheet"
          />
          <MakerCard
            href="/make/counting"
            title="Counting sheet"
            text="Choose numbers 1–5, 1–10 or 1–20 and pictures like apples, stars or ducks."
            cta="Make counting sheet"
          />
          <MakerCard
            href="/make/blank-paper"
            title="Handwriting paper"
            text="Blank lined paper in four sizes, with a dashed middle line or a picture box. Free, no account needed."
            cta="Make handwriting paper"
          />
        </section>

        <section aria-labelledby="how" className="mt-16">
          <h2 id="how" className="text-[1.8rem]">
            How it works
          </h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {[
              ["Pick a sheet", "Choose your child’s age and an activity, or make a sheet with their name."],
              ["Download the PDF", "Sign in with a free account and download in A4 or US Letter."],
              ["Print and practise", "Print at actual size. Start at the green dot and trace along the dashes."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <TracedNumber n={i + 1} />
                <div>
                  <h3 className="text-[1.25rem]">{title}</h3>
                  <p className="text-pencil mt-1">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="faq" className="mt-16 grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="faq" className="text-[1.8rem]">
              Questions parents ask
            </h2>
            <Link href="/faq" className="text-crayon mt-3 inline-block font-semibold underline underline-offset-2">
              Read all questions
            </Link>
          </div>
          <FaqList limit={4} />
        </section>
      </Container>
    </>
  );
}

/** Popular searches under the home search box: the festival on now first. */
const POPULAR = [
  { label: "Letter A", href: "/worksheets?q=letter+a" },
  { label: "Counting 1–10", href: "/worksheets/counting/counting" },
  { label: "Colouring pages", href: "/worksheets/drawing/colouring-pages" },
  { label: "Dot-to-dot", href: "/worksheets/puzzles/dot-to-dot" },
  { label: "Name tracing", href: "/make/name-tracing" },
];

async function HomeSearch() {
  const [count, festivals] = await Promise.all([getPublishedCount(["en"]), getFestivalLinks()]);
  const chips = [...festivals.map((f) => ({ label: f.label, href: f.href })), ...POPULAR];
  return (
    <>
      <SearchBox placeholder={`Search ${count.toLocaleString("en-GB")} worksheets: letter A, snowman, counting…`} />
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-pencil text-[0.95rem]">Popular:</span>
        {chips.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="border-edge bg-sheet hover:border-crayon hover:text-crayon inline-flex min-h-9 items-center rounded-full border px-3 text-[0.95rem] font-semibold"
          >
            <Sp>{c.label}</Sp>
          </Link>
        ))}
      </div>
    </>
  );
}

async function FestivalRows() {
  const showing = await getShowingFestivals();
  return showing.map((s) => {
    const festival = festivalBySlug(s.slug);
    return festival ? <FestivalHomeBlock key={s.slug} festival={festival} summary={s} /> : null;
  });
}

async function HowToDrawRow() {
  const ds = (await getPublicDrawings()).slice(0, 6);
  if (!ds.length) return null;
  return (
    <section aria-labelledby="how-to-draw" className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="how-to-draw" className="text-[1.8rem]">
          How to Draw
        </h2>
        <Link href="/how-to-draw" className="text-crayon font-semibold underline underline-offset-2">
          All drawings
        </Link>
      </div>
      <p className="text-pencil mt-1">Easy step-by-step drawing from shapes your child already knows.</p>
      <ul className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-6">
        {ds.map((d) => (
          <li key={d.slug}>
            <Link href={`/how-to-draw/${d.slug}`} className="paper hover:border-crayon group flex flex-col items-center gap-1 p-3 text-center">
              <DrawingSvg d={d} className="aspect-square w-full" />
              <span className="group-hover:text-crayon font-semibold">{d.title.gb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function SkillsRow() {
  return <SkillTiles sections={await getSkillSections()} limit={5} />;
}

/** Latest Parent Corner articles (hidden until there are some). */
async function ParentCornerRow() {
  const articles = await getArticles({ languages: regionLanguages((await getRegion()).code), limit: 3 });
  if (!articles.length) return null;
  return (
    <section aria-labelledby="parent-corner" className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="parent-corner" className="text-[1.8rem]">
          From Parent Corner
        </h2>
        <Link href="/parents" className="text-crayon font-semibold underline underline-offset-2">
          All articles
        </Link>
      </div>
      <p className="text-pencil mt-1">Simple ideas for learning at home, with printables to match.</p>
      <div className="mt-5">
        <ArticleGrid articles={articles} />
      </div>
    </section>
  );
}

async function WorkbooksRow() {
  const books = (await getWorkbooks()).filter((b) => !b.regions).slice(0, 4);
  if (!books.length) return null;
  return (
    <section aria-labelledby="workbooks" className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="workbooks" className="text-[1.8rem]">
          Workbooks
        </h2>
        <Link href="/workbooks" className="text-crayon font-semibold underline underline-offset-2">
          See all workbooks
        </Link>
      </div>
      <p className="text-pencil mt-1">Ready-made books with a parent guide, “I did it!” tracker and certificate. Included in Premium.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {books.map((b) => (
          <li key={b.slug}>
            <Link href="/workbooks" className="group block">
              <WorkbookPages w={b} size="sm" />
              <span className="font-display group-hover:text-crayon mt-2 block text-[1.08rem] font-semibold">{b.title}</span>
              <span className="text-pencil text-[0.9rem]">
                {b.pageCount} pages · ages {b.ages}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function BrowseSections() {
  const [{ grades, categories, sections }, summary, counts, region] = await Promise.all([
    getTaxonomy(),
    getBrowseSummary(),
    getSectionCounts(),
    getRegion(),
  ]);
  return (
    <>
      <section aria-labelledby="by-age" className="mt-12">
        <h2 id="by-age" className="text-[1.8rem]">
          Choose an age
        </h2>
        <div className="mt-5">
          <BrowseByAge grades={grades} counts={summary.gradeCounts} />
        </div>
      </section>
      <section aria-labelledby="by-activity" className="mt-14">
        <h2 id="by-activity" className="text-[1.8rem]">
          Choose an activity
        </h2>
        <div className="mt-5">
          <BrowseByActivity
            categories={categories}
            summary={summary.categories}
            sections={sections.filter((s) => s.language === "en")}
            sectionCounts={counts.sections}
          />
        </div>
      </section>
      {/* Hindi worksheets are shown to visitors in India only. */}
      {showsHindi(region.code) ? <HindiBlock sections={sections.filter((s) => s.language === "hi")} counts={counts.sections} /> : null}
    </>
  );
}

/** "Hindi worksheets / हिंदी वर्कशीट": a link to the Hindi hub with its sections. */
function HindiBlock({ sections, counts }: { sections: { slug: string; name: string; nativeName: string | null }[]; counts: Record<string, number> }) {
  const total = sections.reduce((n, s) => n + (counts[s.slug] ?? 0), 0);
  return (
    <section aria-labelledby="hindi" className="mt-14">
      <div className="paper flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="hindi" className="text-[1.8rem]">
            Hindi worksheets · <span lang="hi">हिंदी वर्कशीट</span>
          </h2>
          <p className="text-pencil mt-1">
            Swar, vyanjan, matra, barakhadi, Hindi numbers and words for Nursery, LKG and UKG.
            {total ? ` ${total.toLocaleString("en-GB")} sheets.` : " Coming soon."}
          </p>
          {sections.length ? (
            <p className="mt-2 flex flex-wrap gap-2">
              {sections.map((s) => (
                <span key={s.slug} className="bg-tint-tracing rounded-full px-3 py-0.5 text-[0.95rem] font-semibold">
                  {s.nativeName ? <span lang="hi">{s.nativeName}</span> : null} {s.name}
                </span>
              ))}
            </p>
          ) : null}
        </div>
        <ButtonLink href="/hindi" className="self-start sm:self-center">
          Open Hindi worksheets
        </ButtonLink>
      </div>
    </section>
  );
}

async function NewToday() {
  const region = await getRegion();
  const { items } = await getNewToday({ limit: 4, languages: regionLanguages(region.code) });
  return <SheetGrid sheets={items} />;
}

function MakerCard({ href, title, text, cta }: { href: string; title: string; text: string; cta: string }) {
  return (
    <div className="paper flex flex-col gap-2 p-6">
      <h3 className="text-[1.4rem]">{title}</h3>
      <p className="text-pencil">{text}</p>
      <ButtonLink href={href} variant="secondary" className="mt-3 self-start">
        {cta}
      </ButtonLink>
    </div>
  );
}

async function DeletedNotice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { accountDeleted } = await searchParams;
  if (accountDeleted !== "1") return null;
  return (
    <Container className="pt-6">
      <Alert tone="success" title="Your account has been deleted">
        We’ve removed your account and everything linked to it. Thank you for using TraceTots.
      </Alert>
    </Container>
  );
}
