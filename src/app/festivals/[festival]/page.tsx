import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { SheetGrid, SheetGridSkeleton } from "@/components/sheets/sheet-thumb";
import { CollectionChips, FestivalPictures, festivalPath } from "@/components/festivals/festival-parts";
import { Sp } from "@/components/region/regional-text";
import { FESTIVALS, festivalBySlug, type Festival } from "@/config/festivals";
import { getTaggedCounts, getTaggedSheets } from "@/lib/worksheets/queries";
import { breadcrumbJsonLd, jsonLdHtml, learningResourceJsonLd } from "@/lib/maths/seo";

export function generateStaticParams() {
  return FESTIVALS.map((f) => ({ festival: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/festivals/[festival]">): Promise<Metadata> {
  const f = festivalBySlug((await params).festival);
  if (!f) return {};
  return { title: { absolute: f.metaTitle }, description: f.description, alternates: { canonical: festivalPath(f) } };
}

export default function FestivalPage({ params }: PageProps<"/festivals/[festival]">) {
  return (
    <Suspense
      fallback={
        <Container>
          <SheetGridSkeleton />
        </Container>
      }
    >
      <FestivalContent params={params} />
    </Suspense>
  );
}

async function FestivalContent({ params }: Pick<PageProps<"/festivals/[festival]">, "params">) {
  const f = festivalBySlug((await params).festival);
  if (!f) notFound();
  const jsonLd = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Festivals", path: "/festivals" },
      { name: f.h1, path: festivalPath(f) },
    ]),
    learningResourceJsonLd({
      name: f.h1,
      description: f.description,
      path: festivalPath(f),
      levels: ["Nursery", "LKG", "UKG"],
      ages: [3, 6],
      teaches: ["Letter formation", "Pencil control", "Colours", "Counting"],
    }),
  ];
  return (
    <Container>
      {jsonLd.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(d)} />
      ))}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageIntro
          title={f.h1}
          intro={<Sp>{f.intro}</Sp>}
          crumbs={[
            { href: "/", label: "Home" },
            { href: "/festivals", label: "Festivals" },
          ]}
        />
        <div className="hidden pb-6 sm:block">
          <FestivalPictures festival={f} size={72} />
        </div>
      </div>
      <Suspense fallback={<SheetGridSkeleton />}>
        <Collections festival={f} />
      </Suspense>
      <section aria-labelledby="about" className="mt-14 mb-12 max-w-2xl">
        <h2 id="about" className="mb-3 text-[1.4rem]">
          About these printables
        </h2>
        <div className="text-pencil flex flex-col gap-3 text-[1.05rem]">
          {f.about.map((t) => (
            <p key={t}>
              <Sp>{t}</Sp>
            </p>
          ))}
        </div>
      </section>
    </Container>
  );
}

/** A row of the most downloaded sheets for each collection, with a link to all of them. */
async function Collections({ festival: f }: { festival: Festival }) {
  const [counts, ...rows] = await Promise.all([
    getTaggedCounts(f.tags),
    ...f.collections.map((c) => getTaggedSheets(f.tags, { category: c.category, limit: 4 })),
  ]);
  if (!counts.total)
    return (
      <p className="paper p-6 text-[1.1rem]">
        New {f.name} sheets are on their way. Meanwhile, have a look at{" "}
        <Link href="/worksheets" className="text-crayon font-semibold underline underline-offset-2">
          all worksheets
        </Link>
        .
      </p>
    );
  return (
    <>
      <CollectionChips festival={f} counts={counts.byCategory} />
      {f.collections.map((c, i) =>
        rows[i]!.length ? (
          <section key={c.slug} aria-labelledby={c.slug} className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id={c.slug} className="text-[1.6rem]">
                <Link href={festivalPath(f, c.slug)} className="hover:text-crayon">
                  <Sp>{c.h1}</Sp>
                </Link>
              </h2>
              <Link href={festivalPath(f, c.slug)} className="text-crayon font-semibold underline underline-offset-2">
                See all {counts.byCategory[c.category]}
              </Link>
            </div>
            <p className="text-pencil mt-1 max-w-3xl">
              <Sp>{c.intro}</Sp>
            </p>
            <div className="mt-5">
              <SheetGrid sheets={rows[i]!} priorityCount={i === 0 ? 4 : 0} />
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}
