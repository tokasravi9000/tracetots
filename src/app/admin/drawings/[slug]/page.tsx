import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionButton, ActionForm, Field } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { checkDrawing, svgStrokeWidth } from "@/lib/drawings/checks";
import { parseStepSvg } from "@/lib/drawings/parse";
import { generateDrawingSheetsAction, moveStepAction, saveDrawingAction, setDrawingReviewedAction } from "@/lib/drawings/actions";
import { FORMATS, FORMAT_KEYS, formatAges } from "@/lib/generators/how-to-draw";

export const metadata: Metadata = { title: "Drawing editor" };

export default function DrawingEditorPage({ params }: PageProps<"/admin/drawings/[slug]">) {
  return (
    <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/drawings/[slug]">, "params">) {
  await requireAdmin();
  const { slug } = await params;
  const d = await db.drawing.findUnique({ where: { slug } });
  if (!d) notFound();
  const parsed = parseStepSvg(d.svg);
  const issues = parsed.ok ? checkDrawing(parsed.drawing, d.instructions, { strokeWidth: svgStrokeWidth(d.svg) }) : parsed.errors.map((problem) => ({ step: undefined, problem }));
  const n = parsed.ok ? parsed.drawing.steps.length : 0;
  const sheets = await db.worksheet.findMany({ where: { section: { slug: "how-to-draw" }, generationParams: { path: ["theme"], equals: slug } }, select: { id: true, slug: true, title: true, status: true }, orderBy: { slug: "asc" } });
  const v = d.updatedAt.getTime();
  return (
    <>
      <p className="text-pencil">
        <Link href="/admin/drawings" className="text-crayon underline">
          Drawings
        </Link>{" "}
        / {d.slug}
      </p>
      <h1 className="text-[2rem]">{d.titleEnGB}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className={`font-semibold ${d.reviewed ? "text-success" : "text-danger"}`}>
          {d.reviewed ? `✓ Reviewed by ${d.reviewedBy} on ${d.reviewedAt?.toLocaleDateString("en-GB")}` : "Not reviewed: its sheets can't publish"}
        </span>
        {d.reviewed ? (
          <ActionButton action={setDrawingReviewedAction as never} args={[{ slug, reviewed: false }]} label="Mark not reviewed" variant="danger" confirm="Take this drawing's sheets off the site?" />
        ) : (
          <ActionButton action={setDrawingReviewedAction as never} args={[{ slug, reviewed: true }]} label="Mark reviewed and publish sheets" variant="primary" />
        )}
        <ActionButton action={generateDrawingSheetsAction as never} args={[{ slug }]} label="Make / rebuild sheets" />
      </div>

      {issues.length ? (
        <div className="border-danger mt-4 rounded-md border-2 p-4">
          <p className="font-semibold">Check before reviewing:</p>
          <ul className="list-disc pl-5">
            {issues.map((i) => (
              <li key={`${i.step}${i.problem}`}>{i.step ? `Step ${i.step}: ` : ""}{i.problem}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-success mt-4 font-semibold">✓ All checks pass: every step adds new lines, nothing is cut off, lines are thick enough, one instruction per step.</p>
      )}

      <section className="mt-8">
        <h2 className="text-[1.4rem]">Steps ({n})</h2>
        <p className="text-pencil">Detected step layers, in order. Earlier steps are grey; the new lines are black. Moving a step needs a new review.</p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {Array.from({ length: n }, (_, i) => (
            <li key={i} className="paper flex flex-col items-center gap-1 p-2">
              <span className="font-bold">Step {i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/admin/drawings/${slug}/preview?step=${i + 1}&v=${v}`} alt={`Step ${i + 1}`} width={110} height={110} />
              <span className="text-pencil text-center text-[0.8rem]">{d.instructions[i]}</span>
              <span className="flex gap-1">
                {i > 0 ? <ActionButton action={moveStepAction as never} args={[{ slug, step: i + 1, dir: "up" }]} label="←" /> : null}
                {i < n - 1 ? <ActionButton action={moveStepAction as never} args={[{ slug, step: i + 1, dir: "down" }]} label="→" /> : null}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="paper mt-8 p-5">
        <h2 className="mb-3 text-[1.4rem]">Details</h2>
        <ActionForm action={saveDrawingAction} submitLabel="Save (sheets are rebuilt)" booleans={["symmetric"]} hidden={{ slug }}>
          <Field label="Title (UK, India, EU)"><input name="titleEnGB" defaultValue={d.titleEnGB} className={field} /></Field>
          <Field label="Title (USA)"><input name="titleEnUS" defaultValue={d.titleEnUS} className={field} /></Field>
          <Field label="Title (Hindi)"><input name="titleHi" lang="hi" defaultValue={d.titleHi} className={field} /></Field>
          <Field label="Theme">
            <select name="theme" defaultValue={d.theme} className={field}>
              {["animals", "nature", "things", "seasonal"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Difficulty (EASY 3–4 steps, MEDIUM 5–6, HARD 7–8)">
            <select name="difficulty" defaultValue={d.difficulty} className={field}>
              <option value="EASY">EASY (ages 3–5)</option>
              <option value="MEDIUM">MEDIUM (ages 4–6)</option>
              <option value="HARD">HARD (ages 5–6)</option>
            </select>
          </Field>
          <Field label="Shapes used (comma separated)"><input name="shapes" defaultValue={d.shapes.join(", ")} className={field} /></Field>
          <Field label="Licence"><input name="license" defaultValue={d.license} placeholder="CC0-1.0" className={field} /></Field>
          <Field label="Source"><input name="source" defaultValue={d.source} placeholder="Drawn for TraceTots by …" className={field} /></Field>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input type="checkbox" name="symmetric" defaultChecked={d.symmetric} className="accent-crayon size-5" />
            <span>Symmetric (makes a “Finish the other half” sheet)</span>
          </label>
          <Field label={`Instructions: one line per step (${n} lines, simple words)`} wide>
            <textarea name="instructions" rows={Math.max(4, n + 1)} defaultValue={d.instructions.join("\n")} className={`${field} py-2`} />
          </Field>
        </ActionForm>
      </section>

      <section className="mt-8">
        <h2 className="text-[1.4rem]">All formats (A4)</h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-3">
          {FORMAT_KEYS.filter((f) => formatAges({ difficulty: d.difficulty, symmetric: d.symmetric }, f).length).map((f) => (
            <li key={f} className="paper p-2">
              <p className="mb-1 font-semibold">{FORMATS[f].name}</p>
              <a href={`/api/admin/drawings/${slug}/preview?format=${f}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/admin/drawings/${slug}/preview?format=${f}&v=${v}`} alt={`${FORMATS[f].name} preview`} className="border-edge w-full border" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-[1.4rem]">Sheets ({sheets.length})</h2>
        <ul className="mt-2">
          {sheets.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/worksheets/${s.id}/view`} className="text-crayon underline">{s.title}</Link> · {s.status.toLowerCase().replace("_", " ")}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
