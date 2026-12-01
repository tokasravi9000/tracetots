import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { UploadDrawing } from "@/components/drawings/upload-drawing";
import { ActionButton } from "@/components/admin/action-form";
import { setAgentTaskStatusAction } from "@/lib/agents/actions";
import { checkDrawing, svgStrokeWidth } from "@/lib/drawings/checks";
import { parseStepSvg } from "@/lib/drawings/parse";

export const metadata: Metadata = { title: "Drawings" };

export default function DrawingsAdminPage() {
  return (
    <>
      <h1 className="text-[2rem]">How to Draw: drawings</h1>
      <p className="text-pencil mt-1 max-w-3xl">
        Step drawings for the How to Draw sheets. Each drawing is an SVG with one layer per step (<code>&lt;g id=&quot;step-1&quot;&gt;</code>…). Sheets only publish
        after a drawing is reviewed here. Original drawings only; record the licence and source.{" "}
        <Link href="/admin/docs/step-drawing-svg-format" className="text-crayon underline">
          SVG format
        </Link>{" "}
        ·{" "}
        <Link href="/admin/docs/drawing-editor" className="text-crayon underline">
          Editor help
        </Link>
      </p>
      <section className="paper mt-6 p-5">
        <h2 className="mb-3 text-[1.3rem]">Upload a drawing</h2>
        <UploadDrawing />
      </section>
      <Suspense>
        <Suggestions />
      </Suspense>
      <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
        <List />
      </Suspense>
    </>
  );
}

/** Draft tasks from the content agent ("needs new SVG: …"). */
async function Suggestions() {
  await requireAdmin();
  const tasks = await db.agentTask.findMany({ where: { kind: "NEW_DRAWING", status: "OPEN" }, orderBy: { createdAt: "desc" }, take: 20 });
  if (!tasks.length) return null;
  return (
    <section className="paper mt-6 p-5">
      <h2 className="text-[1.3rem]">Suggested by the content agent</h2>
      <p className="text-pencil text-[0.95rem]">Ideas only: draw the SVG, upload it above and review it. Nothing is drawn or published automatically.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {tasks.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-edge pb-2">
            <span>
              <strong>{t.title}</strong>
              <span className="text-pencil block text-[0.9rem]">{t.detail}</span>
            </span>
            <span className="flex gap-2">
              <ActionButton action={setAgentTaskStatusAction as never} args={[{ id: t.id, status: "DONE" }]} label="Done" />
              <ActionButton action={setAgentTaskStatusAction as never} args={[{ id: t.id, status: "DISMISSED" }]} label="Dismiss" />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function List() {
  await requireAdmin();
  const [rows, counts] = await Promise.all([
    db.drawing.findMany({ orderBy: [{ theme: "asc" }, { slug: "asc" }] }),
    db.worksheet.groupBy({ by: ["status"], where: { section: { slug: "how-to-draw" } }, _count: true }),
  ]);
  const reviewed = rows.filter((r) => r.reviewed).length;
  return (
    <section className="mt-8">
      <p className="mb-3">
        <strong>{rows.length}</strong> drawings · <strong>{reviewed}</strong> reviewed · sheets:{" "}
        {counts.map((c) => `${c._count} ${c.status.toLowerCase().replace("_", " ")}`).join(", ") || "none yet"}
      </p>
      <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {rows.map((r) => {
          const p = parseStepSvg(r.svg);
          const issues = p.ok ? checkDrawing(p.drawing, r.instructions, { strokeWidth: svgStrokeWidth(r.svg) }).length : 1;
          return (
            <li key={r.slug}>
              <Link href={`/admin/drawings/${r.slug}`} className="paper hover:border-crayon flex h-full flex-col items-center gap-1 p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/admin/drawings/${r.slug}/preview`} alt="" width={110} height={110} />
                <span className="font-semibold">{r.titleEnGB}</span>
                <span className="text-pencil text-[0.85rem]">
                  {r.theme} · {r.difficulty.toLowerCase()} · {p.ok ? p.drawing.steps.length : "?"} steps
                </span>
                <span className={`text-[0.85rem] font-semibold ${r.reviewed ? "text-success" : "text-danger"}`}>
                  {r.reviewed ? "✓ reviewed" : "not reviewed"}
                  {issues ? ` · ${issues} to fix` : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
