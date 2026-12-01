import type { Metadata } from "next";
import { ENABLED_LANGUAGES } from "@/config/languages";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionForm, Field } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { savePackAction } from "@/lib/admin/billing-actions";
import { PACK_TIER_NAMES } from "@/config/prices";

export const metadata: Metadata = { title: "Edit pack" };

export default function EditPackPage({ params }: PageProps<"/admin/packs/[id]">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: Pick<PageProps<"/admin/packs/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const pack = id === "new" ? null : await db.pack.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" }, include: { worksheet: { select: { slug: true } } } } } });
  if (id !== "new" && !pack) notFound();
  return (
    <>
      <h1 className="mb-6 text-[2rem]">{pack ? `Edit: ${pack.title}` : "New pack"}</h1>
      <div className="paper p-5 sm:p-7">
        <ActionForm action={savePackAction} submitLabel="Save pack" booleans={["published"]} hidden={pack ? { id: pack.id } : undefined}>
          <Field label="Title"><input name="title" defaultValue={pack?.title} required className={field} /></Field>
          <Field label="Web address (slug)"><input name="slug" defaultValue={pack?.slug} required className={field} /></Field>
          <Field label="Description" wide><textarea name="description" defaultValue={pack?.description} rows={3} required className={`${field} py-2`} /></Field>
          <Field label="Price">
            <select name="priceTier" defaultValue={pack?.priceTier ?? "small"} className={field}>
              {Object.entries(PACK_TIER_NAMES).map(([k, v]) => (
                <option key={k} value={k}>{v} (prices in Admin → Plans &amp; prices)</option>
              ))}
            </select>
          </Field>
          <Field label="Language"><select name="language" defaultValue={pack?.language ?? "en"} className={field}>{ENABLED_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.code === "en" ? "English" : `${l.native} (${l.name})`}</option>)}</select></Field>
          <label className="flex items-center gap-3 self-end"><input type="checkbox" name="published" defaultChecked={pack?.published ?? false} className="size-5 accent-crayon" /> Published</label>
          <Field label="Sheets: one web address per line, in order (e.g. small-letter-a-trace-write)" wide>
            <textarea name="sheets" defaultValue={pack?.items.map((i) => i.worksheet.slug).join("\n")} rows={14} className={`${field} py-2 font-mono text-[0.9rem]`} />
          </Field>
        </ActionForm>
        <p className="mt-3 text-[0.9rem] text-pencil">Prices per tier are set in src/config/pricing.ts. Tip: copy a sheet’s address from its page URL after /worksheet/.</p>
      </div>
    </>
  );
}
