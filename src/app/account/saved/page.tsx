import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { getSavedWorksheets } from "@/lib/worksheets/user-queries";
import { SheetThumb } from "@/components/sheets/sheet-thumb";
import { RemoveSavedButton } from "@/components/account/remove-saved";

export const metadata: Metadata = { title: "Saved sheets" };

export default function SavedPage() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading your saved sheets…</p>}>
      <Saved />
    </Suspense>
  );
}

async function Saved() {
  const user = await requireUser("/account/saved");
  const sheets = await getSavedWorksheets(user.id);
  if (!sheets.length) {
    return (
      <div className="paper p-6">
        <p className="font-semibold">You haven’t saved any sheets yet.</p>
        <p className="text-pencil mt-1">
          Tap “Save” on any sheet to keep it here.{" "}
          <Link href="/worksheets" className="text-crayon font-semibold underline">
            Browse worksheets
          </Link>
        </p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {sheets.map((s) => (
        <li key={s.id} className="flex flex-col gap-1">
          <SheetThumb sheet={s} />
          <RemoveSavedButton worksheetId={s.id} title={s.title} />
        </li>
      ))}
    </ul>
  );
}
