import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { DrawingSvg } from "@/components/drawings/drawing-svg";
import { FormatTabs } from "@/components/drawings/format-tabs";
import { HindiTitle } from "@/components/drawings/hindi-title";
import { StepPlayer } from "@/components/drawings/step-player";
import { DownloadPanel } from "@/components/sheets/download-panel";
import { GradeName, Sp } from "@/components/region/regional-text";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { isSaved } from "@/lib/worksheets/user-queries";
import { withArticle } from "@/lib/drawings/data";
import { DIFFICULTY_NAME, getPublicDrawings, type PublicDrawing } from "@/lib/drawings/queries";

export async function generateStaticParams() {
  const ds = await getPublicDrawings();
  // At least one param is needed to build; an unknown slug renders "not found".
  return ds.length ? ds.map((d) => ({ slug: d.slug })) : [{ slug: "bird" }];
}

const find = async (slug: string) => (await getPublicDrawings()).find((d) => d.slug === slug) ?? null;

export async function generateMetadata({ params }: PageProps<"/how-to-draw/[slug]">): Promise<Metadata> {
  const d = await find((await params).slug);
  if (!d) return {};
  const a = withArticle(d.title.gb);
  return {
    title: { absolute: `How to Draw ${a} for Kids – Easy Step by Step Printable · TraceTots` },
    description: `Learn how to draw ${a} in ${d.steps.length} easy steps from simple shapes. Free printable step-by-step drawing sheets, trace and draw, and colouring page for kids. (Hindi: ${d.title.hi} कैसे बनाएं)`,
    alternates: { canonical: `/how-to-draw/${d.slug}` },
  };
}

export default function DrawingPage({ params }: PageProps<"/how-to-draw/[slug]">) {
  return (
    <Container>
      <Suspense fallback={<div className="h-[50rem]" />}>
        <Content params={params} />
      </Suspense>
    </Container>
  );
}

async function Content({ params }: Pick<PageProps<"/how-to-draw/[slug]">, "params">) {
  const d = await find((await params).slug);
  if (!d) notFound();
  const title = `How to Draw ${withArticle(d.title.gb)}`;
  return (
    <>
      <PageIntro
        title={title}
        intro={
          <>
            <HindiTitle hi={d.title.hi} className="text-ink mb-1 block text-[1.3rem] font-semibold" />
            <span>
              {d.steps.length} easy steps using {d.shapes.slice(0, 3).join(", ")}. {DIFFICULTY_NAME[d.difficulty]} ·{" "}
              {d.ageGroups.map((a, i) => (
                <span key={a}>
                  {i ? ", " : ""}
                  <GradeName slug={a} fallback={`age ${a.replace("-", "–")}`} />
                </span>
              ))}
            </span>
          </>
        }
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/how-to-draw", label: "How to Draw" },
        ]}
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col items-start gap-4">
          <div className="paper w-full max-w-sm p-6">
            <DrawingSvg d={d} title={`The finished ${d.title.gb.toLowerCase()}`} />
          </div>
          <StepPlayer d={d} title={title} />
          <ol className="flex list-decimal flex-col gap-1 pl-6 text-[1.05rem]">
            {d.instructions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="text-pencil">Tip: say each step out loud and let your child draw it. It’s fine if it looks different: praise the try!</p>
        </div>
        <div>
          <h2 className="mb-3 text-[1.5rem]">Printable sheets</h2>
          <FormatTabs
            tabs={d.sheets.map((s) => ({
              key: s.format,
              label: s.formatName,
              panel: (
                <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr]">
                  <div className="bg-tint-colouring rounded-md p-3">
                    <Image src={`/api/previews/${s.id}`} loading="eager" alt={`Preview: ${s.formatName}`} width={s.previewWidth} height={s.previewHeight} sizes="(min-width:1024px) 30vw, 90vw" className="border-edge h-auto w-full border bg-white" />
                  </div>
                  <Suspense fallback={<div className="h-40" />}>
                    <Download sheet={s} />
                  </Suspense>
                </div>
              ),
            }))}
          />
          <Suspense>
            <AllFormats d={d} />
          </Suspense>
          <p className="mt-6">
            <Link href="/how-to-draw" className="text-crayon font-semibold underline">
              More drawings
            </Link>{" "}
            ·{" "}
            <Link href="/workbooks" className="text-crayon font-semibold underline">
              <Sp>Drawing workbooks</Sp>
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

async function Download({ sheet }: { sheet: PublicDrawing["sheets"][number] }) {
  const user = await getCurrentUser();
  const saved = user ? await isSaved(user.id, sheet.id) : false;
  return (
    <DownloadPanel
      key={user?.paperSize}
      worksheetId={sheet.id}
      slug={sheet.slug}
      signedIn={Boolean(user)}
      defaultPaper={user?.paperSize ?? "A4"}
      paperSizes={["A4", "LETTER"]}
      initiallySaved={saved}
      isPremium={sheet.isPremium}
      imageDownload={sheet.imageDownload}
      packs={[]}
    />
  );
}

/** "Download all formats" is a Premium feature. */
async function AllFormats({ d }: { d: PublicDrawing }) {
  const user = await getCurrentUser();
  const ent = await getEntitlements(user?.id);
  return (
    <div className="paper mt-6 flex flex-wrap items-center justify-between gap-3 p-4">
      <p>
        <strong>All {d.sheets.length} formats</strong> in one PDF. <span className="text-pencil">Premium</span>
      </p>
      {ent.premium ? (
        <span className="flex gap-2">
          <a href={`/api/how-to-draw/${d.slug}/all?paper=A4`} className="bg-crayon min-h-11 rounded-lg px-4 py-2.5 font-semibold text-white">Download all (A4)</a>
          <a href={`/api/how-to-draw/${d.slug}/all?paper=LETTER`} className="border-edge min-h-11 rounded-lg border-2 px-4 py-2 font-semibold">US Letter</a>
        </span>
      ) : (
        <Link href="/pricing" className="bg-ink min-h-11 rounded-lg px-4 py-2.5 font-semibold text-white">★ Get Premium</Link>
      )}
    </div>
  );
}
