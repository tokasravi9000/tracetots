"use client";

import { useRouter } from "next/navigation";
import { field } from "./styles";

/** "Type of sheet" filter for the review queue (keeps the URL shareable: ?section=…). */
export function ReviewFilter({ sections, allTotal, current }: { sections: { slug: string; name: string; count: number }[]; allTotal: number; current?: string }) {
  const router = useRouter();
  return (
    <label className="mt-5 flex flex-wrap items-center gap-2">
      <span className="font-semibold">Type of sheet</span>
      <select value={current ?? ""} onChange={(e) => router.push(e.target.value ? `/admin/review?section=${e.target.value}` : "/admin/review")} className={field}>
        <option value="">All types ({allTotal})</option>
        {sections.map((s) => (
          <option key={s.slug} value={s.slug}>
            {s.name} ({s.count})
          </option>
        ))}
      </select>
    </label>
  );
}
