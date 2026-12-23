import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GradeName, Sp } from "@/components/region/regional-text";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/page-intro";
import { DownloadPanel } from "@/components/sheets/download-panel";
import { ViewPing } from "@/components/sheets/view-ping";
import { SheetGrid, TINT_BG } from "@/components/sheets/sheet-thumb";
import { getCurrentUser } from "@/lib/auth/dal";
import { isSaved } from "@/lib/worksheets/user-queries";
import { SuppliesBlock } from "@/components/billing/supplies";
import { HINDI_PAGES } from "@/config/hindi-seo";
import { MoreFestivalSheets } from "@/components/festivals/festival-parts";
import { getEntitlements } from "@/lib/billing/entitlements";
import {
  getPublishedSlugs,
  getRelatedWorksheets,
  getTaxonomy,
  getWorksheetBySlug,
  type WorksheetDetail,
} from "@/lib/worksheets/queries";

export async function generateStaticParams() {
  const slugs = await getPublishedSlugs();
  return slugs.slice(0, 20).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/worksheet/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const sheet = await getWorksheetBySlug(slug);
  if (!sheet) return { title: "Worksheet not found" };
  return {
    title: sheet.subtitle ? `${sheet.title} – ${sheet.subtitle}` : `${sheet.title} – free printable worksheet`,
    description: `${sheet.description} ${sheet.ageLabel}. Free PDF in A4 and US Letter.`,
    alternates: { canonical: `/worksheet/${sheet.slug}` },
    openGraph: { type: "article", title: sheet.title, description: sheet.description },
  };
}

export default function WorksheetPage({ params }: PageProps<"/worksheet/[slug]">) {
  return (
    <Container>
      <Suspense fallback={<div className="h-[70vh]" />}>
        <WorksheetContent params={params} />
      </Suspense>
    </Container>
  );
}

const DIFFICULTY = { EASY: "Easy", MEDIUM: "A little harder", HARD: "Challenge" } as const;

/** Hindi sections live under /hindi/<type>. */
const hindiPath = (section: string) => {
  const slug = Object.entries(HINDI_PAGES).find(([, p]) => p.section === section)?.[0];
  return slug ? `/hindi/${slug}` : null;
};

async function WorksheetContent({ params }: Pick<PageProps<"/worksheet/[slug]">, "params">) {
  const { slug } = await params;
  const sheet = await getWorksheetBySlug(slug);
  if (!sheet) notFound();
  const [{ grades }, related] = await Promise.all([
    getTaxonomy(),
    getRelatedWorksheets(
      sheet.id,
      sheet.categoryId,
      sheet.grades.map((g) => g.id),
      4,
      sheet.language,
    ),
  ]);
  const gradeNames = sheet.grades.map((g) => {
    const info = grades.find((x) => x.slug === g.slug);
    return { slug: g.slug, name: g.name, fallback: info?.localNames ?? "" };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: sheet.subtitle ? `${sheet.title} – ${sheet.subtitle}` : sheet.title,
    inLanguage: sheet.language,
    description: sheet.description,
    educationalLevel: sheet.ageLabel,
    learningResourceType: "Worksheet",
    isAccessibleForFree: true,
    typicalAgeRange: `${Math.min(...sheet.grades.map((g) => g.minAge))}-${Math.max(...sheet.grades.map((g) => g.maxAge))}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-pencil pt-6 text-[0.95rem]">
        <ol className="flex flex-wrap gap-1.5">
          <li className="after:ml-1.5 after:content-['/']">
            <Link href={sheet.language === "hi" ? "/hindi" : "/worksheets"} className="hover:text-crayon hover:underline">
              {sheet.language === "hi" ? "Hindi worksheets" : "Worksheets"}
            </Link>
          </li>
          <li className={sheet.sectionSlug ? "after:ml-1.5 after:content-['/']" : ""}>
            <Link href={`/worksheets/${sheet.categorySlug}`} className="hover:text-crayon hover:underline">
              {sheet.categoryName}
            </Link>
          </li>
          {sheet.sectionSlug ? (
            <li>
              <Link
                href={hindiPath(sheet.sectionSlug) ?? `/worksheets/${sheet.categorySlug}/${sheet.sectionSlug}`}
                className="hover:text-crayon hover:underline"
              >
                {sheet.sectionName}
              </Link>
            </li>
          ) : null}
        </ol>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <div className="lg:order-2">
          <h1 className="text-[2rem] leading-[1.45] sm:text-[2.6rem]">
            <span lang={sheet.language !== "en" ? sheet.language : undefined} className="ruled ruled-inline">
              {sheet.language === "en" ? <Sp>{sheet.title}</Sp> : sheet.title}
            </span>
          </h1>
          {sheet.subtitle ? <p className="font-display mt-1 text-[1.25rem] font-semibold">{sheet.subtitle}</p> : null}
          <p className="text-pencil mt-3 text-[1.12rem]">{sheet.description}</p>
          <ViewPing worksheetId={sheet.id} />
          <div className="mt-6">
            <Suspense fallback={<div className="h-36" />}>
              <DownloadArea sheet={sheet} />
            </Suspense>
          </div>
          <Details sheet={sheet} gradeNames={gradeNames} />
        </div>

        <figure className={`rounded-md p-3 sm:p-5 lg:order-1 ${TINT_BG[sheet.tint] ?? "bg-tint-tracing"}`}>
          <Image
            src={`/api/previews/${sheet.id}`}
            alt={`Preview of “${sheet.title}”. The downloaded PDF has no watermark.`}
            width={sheet.previewWidth}
            height={sheet.previewHeight}
            sizes="(min-width: 1024px) 50vw, 100vw"
            preload
            className="border-edge h-auto w-full border bg-white shadow-[3px_3px_0_0_var(--color-edge)]"
          />
          <figcaption className="text-pencil mt-2 text-center text-[0.92rem]">
            Preview. The PDF you download has no watermark.
          </figcaption>
        </figure>
      </div>

      <Suspense>
        <Supplies category={sheet.categorySlug} />
      </Suspense>

      <Suspense>
        <MoreFestivalSheets tags={sheet.tags.map((t) => t.slug)} excludeId={sheet.id} />
      </Suspense>

      {related.length ? (
        <section aria-labelledby="related" className="mt-16">
          <h2 id="related" className="text-[1.7rem]">
            You might also like
          </h2>
          <div className="mt-5">
            <SheetGrid sheets={related} />
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Shopping links are hidden for Premium members ("no ads"). */
async function Supplies({ category }: { category: string }) {
  const user = await getCurrentUser();
  const ent = await getEntitlements(user?.id);
  return ent.showSupplies ? <SuppliesBlock category={category} /> : null;
}

async function DownloadArea({ sheet }: { sheet: WorksheetDetail }) {
  const user = await getCurrentUser();
  const saved = user ? await isSaved(user.id, sheet.id) : false;
  return (
    <DownloadPanel
      worksheetId={sheet.id}
      slug={sheet.slug}
      signedIn={Boolean(user)}
      key={user?.paperSize}
      defaultPaper={user?.paperSize ?? "A4"}
      paperSizes={sheet.paperSizes}
      initiallySaved={saved}
      isPremium={sheet.isPremium}
      imageDownload={sheet.imageDownload}
      packs={sheet.packs}
    />
  );
}

function Details({ sheet, gradeNames }: { sheet: WorksheetDetail; gradeNames: { slug: string; name: string; fallback: string }[] }) {
  return (
    <dl className="divide-edge border-edge mt-8 divide-y divide-dashed border-y border-dashed">
      <Row label="Age">
        <span className="flex flex-col gap-0.5">
          {gradeNames.map((g) => (
            <Link
              key={g.slug}
              href={`/age/${g.slug}`}
              className="text-crayon font-semibold underline-offset-2 hover:underline"
            >
              {g.name} (<GradeName slug={g.slug} fallback={g.fallback} />)
            </Link>
          ))}
        </span>
      </Row>
      <Row label="Activity">
        <Link
          href={`/worksheets/${sheet.categorySlug}`}
          className="text-crayon font-semibold underline-offset-2 hover:underline"
        >
          <Sp>{sheet.categoryName}</Sp>
        </Link>
        {sheet.sectionSlug ? (
          <>
            {" · "}
            <Link
              href={`/worksheets/${sheet.categorySlug}/${sheet.sectionSlug}`}
              className="text-crayon font-semibold underline-offset-2 hover:underline"
            >
              {sheet.sectionName}
            </Link>
          </>
        ) : null}
      </Row>
      <Row label="Skills">
        <span className="flex flex-wrap gap-1.5">
          {sheet.skills.map((s) => (
            <Link
              key={s.slug}
              href={`/worksheets?skill=${s.slug}`}
              className="bg-paper hover:bg-tint-tracing rounded-full px-3 py-1 text-[0.95rem] font-semibold"
            >
              {s.name}
            </Link>
          ))}
        </span>
      </Row>
      <Row label="Level">{DIFFICULTY[sheet.difficulty]}</Row>
      <Row label="Pages">{sheet.pageCount}</Row>
      <Row label="Paper">{sheet.paperSizes.map((p) => (p === "A4" ? "A4" : "US Letter")).join(" and ")}</Row>
    </dl>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3">
      <dt className="text-pencil">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
