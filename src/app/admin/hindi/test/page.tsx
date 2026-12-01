import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { deva, devaWidth, hindiLines, label, rowHeight } from "@/lib/sheets/hindi-blocks";
import { createDoc, type SheetDoc } from "@/lib/sheets/doc";
import { outlineText } from "@/lib/sheets/text";
import { renderSvg } from "@/lib/sheets/render-svg";
import { loadHindiData } from "@/lib/hindi/data";
import { BARAKHADI_K, CONJUNCTS, MATRAS, SWAR, VYANJAN, WORDS, runShapingChecks } from "@/lib/hindi/checks";

export const metadata: Metadata = { title: "Hindi rendering test" };

export default function HindiTestPage() {
  return (
    <>
      <Link href="/admin/hindi" className="text-pencil hover:text-crayon">← Hindi content</Link>
      <h1 className="text-[2rem]">Devanagari rendering test</h1>
      <p className="mt-1 text-pencil">
        Everything below is drawn by the same code that makes the PDFs (HarfBuzz shaping, Hind for tracing, Noto Sans Devanagari for text). Check that matras sit in the
        right place, conjuncts are joined and the headline is unbroken. The same checks run in <code>npm test</code>.
      </p>
      <Suspense fallback={<p className="mt-6 text-pencil">Rendering…</p>}>
        <Render />
      </Suspense>
    </>
  );
}

function sheet(title: string, rows: { label: string; items: string[]; size: number; mode?: "model" | "trace" }[]) {
  const W = 595;
  const height = 60 + rows.reduce((h, r) => h + rowHeight(r.size) * Math.ceil(r.items.reduce((w, t) => w + devaWidth(t, r.size) + 18, 0) / (W - 60)) + 40, 0);
  const doc: SheetDoc = { ...createDoc("A4", title), height };
  let y = 30;
  for (const r of rows) {
    label(doc, r.label, 30, y, 11, { color: "#5B6675" });
    y += 10;
    let x = 30;
    let top = y;
    let base = hindiLines(doc, 30, top, W - 60, r.size);
    for (const t of r.items) {
      const w = devaWidth(t, r.size);
      if (x + w > W - 30) {
        top += rowHeight(r.size) + 6;
        base = hindiLines(doc, 30, top, W - 60, r.size);
        x = 30;
      }
      deva(doc, t, x, base, r.size, r.mode ?? "model");
      x += w + 18;
    }
    y = top + rowHeight(r.size) + 30;
  }
  doc.height = y;
  return renderSvg(outlineText(doc), { pixelWidth: 900 });
}

async function Render() {
  await requireAdmin();
  await ensureShaper();
  const data = await loadHindiData(true);
  const checks = runShapingChecks();
  const failed = checks.filter((c) => !c.ok);
  const svg = sheet("Hindi test", [
    { label: "Swar (vowels)", items: SWAR, size: 46 },
    { label: "Vyanjan (consonants)", items: VYANJAN, size: 46 },
    { label: "Every matra on क", items: MATRAS.map((m) => "क" + m), size: 46 },
    { label: "Barakhadi of क", items: BARAKHADI_K, size: 46 },
    { label: "Conjuncts", items: CONJUNCTS, size: 70 },
    { label: "Tracing style (dashed outline of the real glyph)", items: ["अ", "क्ष", "कि", "श्र", "ज्ञ"], size: 90, mode: "trace" },
    { label: "Words (half letters, reph, matras, numerals)", items: WORDS, size: 34 },
  ]);
  const todo = [...SWAR, ...VYANJAN].filter((l) => !data.strokes[l]?.start);
  return (
    <>
      <section className={`mt-6 rounded-md p-4 ${failed.length ? "bg-tint-puzzles" : "bg-tint-counting"}`}>
        <h2 className="text-[1.3rem]">{failed.length ? `${failed.length} shaping checks FAILED` : `All ${checks.length} shaping checks passed`}</h2>
        <ul className="mt-2 grid gap-1 text-[0.95rem] sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c.name} lang="hi">
              {c.ok ? "✓" : "✗"} {c.name} <span className="text-pencil">({c.detail})</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-6 overflow-x-auto rounded-md border-2 border-edge bg-white p-2">
        <div className="mx-auto max-w-[900px]" dangerouslySetInnerHTML={{ __html: svg }} />
      </section>
      <section className="paper mt-6 p-5">
        <h2 className="text-[1.3rem]">Stroke order TODO ({todo.length} letters)</h2>
        <p className="mt-1 text-pencil">These letters show no start dot or arrows on sheets until their stroke data is added. We never guess.</p>
        <p lang="hi" className="mt-2 text-[1.4rem] leading-relaxed">{todo.join("  ")}</p>
        <Link href="/admin/hindi/strokes" className="mt-2 inline-block font-semibold text-crayon underline">Add stroke order</Link>
      </section>
    </>
  );
}
