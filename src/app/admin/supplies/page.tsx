import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionButton, ActionForm, Field } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { deleteSupplyAction, saveSupplyAction } from "@/lib/admin/billing-actions";

export const metadata: Metadata = { title: "Supplies" };

const CATS = ["tracing", "drawing", "counting", "puzzles", "general"];

function SupplyFields({ s }: { s?: { name: string; url: string; imageUrl: string | null; category: string; note: string; active: boolean; sortOrder: number } }) {
  return (
    <>
      <Field label="Name"><input name="name" defaultValue={s?.name} required className={field} /></Field>
      <Field label="Activity"><select name="category" defaultValue={s?.category ?? "general"} className={field}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Affiliate link" wide><input name="url" type="url" defaultValue={s?.url} required className={field} /></Field>
      <Field label="Image URL (optional)" wide><input name="imageUrl" type="url" defaultValue={s?.imageUrl ?? ""} className={field} /></Field>
      <Field label="Short note" wide><input name="note" defaultValue={s?.note} required className={field} /></Field>
      <Field label="Order"><input name="sortOrder" type="number" min={0} defaultValue={s?.sortOrder ?? 0} className={field} /></Field>
      <label className="flex items-center gap-3 self-end"><input type="checkbox" name="active" defaultChecked={s?.active ?? true} className="size-5 accent-crayon" /> Show on the site</label>
    </>
  );
}

export default function AdminSuppliesPage() {
  return (
    <>
      <h1 className="text-[2rem]">Helpful supplies (affiliate links)</h1>
      <p className="mt-1 text-pencil">Shown on worksheet pages (not for Premium) and on /supplies. Links get rel=&quot;sponsored noopener&quot; and the disclosure line automatically.</p>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <Supplies />
      </Suspense>
    </>
  );
}

async function Supplies() {
  await requireAdmin();
  const items = await db.affiliateProduct.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] });
  return (
    <div className="mt-6 flex flex-col gap-6">
      {items.map((s) => (
        <details key={s.id} className="paper p-4">
          <summary className="flex cursor-pointer flex-wrap justify-between gap-2">
            <span><strong>{s.name}</strong> <span className="text-pencil">· {s.category}{s.active ? "" : " · hidden"}{s.url.includes("example.com") ? " · placeholder link" : ""}</span></span>
            <span className="text-crayon">Edit</span>
          </summary>
          <div className="mt-4">
            <ActionForm action={saveSupplyAction} submitLabel="Save" booleans={["active"]} hidden={{ id: s.id }}>
              <SupplyFields s={s} />
            </ActionForm>
            <div className="mt-3"><ActionButton action={deleteSupplyAction as never} args={[s.id]} label="Delete" confirm={`Delete ${s.name}?`} variant="danger" /></div>
          </div>
        </details>
      ))}
      <section className="paper p-5">
        <h2 className="mb-3 text-[1.3rem]">Add a product</h2>
        <ActionForm action={saveSupplyAction} submitLabel="Add product" booleans={["active"]}>
          <SupplyFields />
        </ActionForm>
      </section>
    </div>
  );
}
