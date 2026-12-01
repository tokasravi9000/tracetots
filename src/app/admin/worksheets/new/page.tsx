import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { getFormOptions } from "@/lib/admin/queries";
import { WorksheetForm } from "@/components/admin/worksheet-form";

export const metadata: Metadata = { title: "Upload a worksheet" };

export default function NewWorksheetPage() {
  return (
    <>
      <h1 className="mb-6 text-[2rem]">Upload a worksheet</h1>
      <Suspense fallback={<p className="text-pencil">Loading…</p>}>
        <NewForm />
      </Suspense>
    </>
  );
}

async function NewForm() {
  await requireAdmin();
  return <WorksheetForm options={await getFormOptions()} />;
}
