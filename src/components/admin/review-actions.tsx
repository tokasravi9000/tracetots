"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setWorksheetStatusAction } from "@/lib/admin/actions";

export function ReviewActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string>();
  const act = (status: "PUBLISHED" | "REJECTED") =>
    start(async () => {
      const r = await setWorksheetStatusAction(id, status);
      if (r.ok) {
        setDone(status === "PUBLISHED" ? "Approved and published." : "Rejected.");
        router.refresh();
      } else setDone(r.message);
    });
  const btn = "min-h-11 rounded-lg px-4 font-display font-semibold disabled:opacity-50";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => act("PUBLISHED")}
          className={`${btn} bg-success hover:bg-success/90 text-white`}
          aria-label={`Approve “${title}”`}
        >
          Approve
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => act("REJECTED")}
          className={`${btn} border-danger text-danger border-2 hover:bg-[#fdecea]`}
          aria-label={`Reject “${title}”`}
        >
          Reject
        </button>
        <Link
          href={`/admin/worksheets/${id}`}
          className={`${btn} border-edge hover:border-crayon hover:text-crayon inline-flex items-center border-2`}
          aria-label={`Edit “${title}”`}
        >
          Edit
        </Link>
      </div>
      <p role="status" className="text-pencil text-[0.95rem]">
        {done}
      </p>
    </div>
  );
}
