import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { ensureShaper, shape } from "@/lib/sheets/devanagari";
import { loadHindiData } from "@/lib/hindi/data";
import { SWAR, VYANJAN } from "@/lib/hindi/checks";
import { StrokeEditor } from "@/components/hindi/stroke-editor";

export const metadata: Metadata = { title: "Hindi stroke order" };

export default function StrokesPage({ searchParams }: PageProps<"/admin/hindi/strokes">) {
  return (
    <>
      <Link href="/admin/hindi" className="text-pencil hover:text-crayon">← Hindi content</Link>
      <h1 className="text-[2rem]">Stroke order</h1>
      <p className="mt-1 text-pencil">
        Add the start dot and stroke arrows for each letter. Letters without data show no dot or arrows on sheets (never guessed). Please have a teacher confirm the order.
        After saving, rebuild the tracing sheets: <code>npm run sheets:rebuild -- --section=hindi-swar</code> (and <code>hindi-vyanjan</code>).
      </p>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Editor({ searchParams }: Pick<PageProps<"/admin/hindi/strokes">, "searchParams">) {
  await requireAdmin();
  await ensureShaper();
  const data = await loadHindiData(true);
  const letters = [...SWAR, ...VYANJAN];
  const chosen = String((await searchParams).letter ?? "");
  const letter = letters.includes(chosen) ? chosen : null;
  const done = letters.filter((l) => data.strokes[l]?.start).length;
  const shaped = letter ? shape(letter, { size: 400, font: "trace" }) : null;
  const existing = letter ? data.strokes[letter] : undefined;
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Letters" className="paper p-4">
        <p className="mb-2 font-semibold">{done} of {letters.length} letters done</p>
        <ul className="flex flex-wrap gap-1.5">
          {letters.map((l) => {
            const has = Boolean(data.strokes[l]?.start);
            return (
              <li key={l}>
                <Link
                  href={`/admin/hindi/strokes?letter=${encodeURIComponent(l)}`}
                  lang="hi"
                  aria-current={l === letter ? "page" : undefined}
                  title={has ? "Has stroke order" : "Stroke order TODO"}
                  className={`flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 px-2 text-[1.3rem] aria-[current=page]:border-crayon ${has ? "border-success/40 bg-tint-counting" : "border-dashed border-edge"}`}
                >
                  {l}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[0.9rem] text-pencil">Dashed = stroke order TODO.</p>
      </nav>
      <div className="paper p-5">
        {letter && shaped ? (
          <>
            <h2 className="mb-2 text-[1.4rem]">
              <span lang="hi">{letter}</span> {existing?.start ? "· has stroke order" : "· stroke order TODO"}
            </h2>
            <StrokeEditor key={letter} letter={letter} d={shaped.d} box={shaped.box} initial={{ start: existing?.start ?? null, strokes: existing?.strokes ?? [] }} />
          </>
        ) : (
          <p className="text-pencil">Choose a letter on the left.</p>
        )}
      </div>
    </div>
  );
}
