"use client";

import { useState } from "react";

/** Downloads the whole pack as one PDF (checked on the server). */
export function PackDownload({ slug, defaultPaper }: { slug: string; defaultPaper: "A4" | "LETTER" }) {
  const [paper, setPaper] = useState(defaultPaper);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select aria-label="Paper size" value={paper} onChange={(e) => setPaper(e.target.value as "A4" | "LETTER")} className="min-h-11 rounded-lg border-2 border-edge bg-sheet px-2">
        <option value="A4">A4</option>
        <option value="LETTER">US Letter</option>
      </select>
      <a href={`/api/packs/${slug}/download?paper=${paper}`} className="inline-flex min-h-11 items-center rounded-lg bg-crayon px-5 font-display font-semibold text-white hover:bg-crayon-dark">
        Download whole pack (PDF)
      </a>
    </div>
  );
}
