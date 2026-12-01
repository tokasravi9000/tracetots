"use client";

import { useMemo } from "react";
import type { SheetDoc } from "@/lib/sheets/doc";
import { renderSvg } from "@/lib/sheets/render-svg";

/**
 * Live preview of a generated sheet, drawn in the browser from the same
 * template the PDF uses. All text in the SVG is escaped by renderSvg.
 */
export function SheetPreview({ doc, fontFamily, label }: { doc: SheetDoc; fontFamily: string; label: string }) {
  const svg = useMemo(() => renderSvg(doc, { fontFamily, pixelWidth: 800 }), [doc, fontFamily]);
  return (
    <div
      role="img"
      aria-label={label}
      className="paper overflow-hidden [&>svg]:h-auto [&>svg]:w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
