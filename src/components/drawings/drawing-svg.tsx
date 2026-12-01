import type { PublicDrawing } from "@/lib/drawings/queries";

/** The finished drawing as inline SVG (thick, round black lines). */
export function DrawingSvg({ d, className = "h-auto w-full", title }: { d: Pick<PublicDrawing, "viewBox" | "steps">; className?: string; title?: string }) {
  return (
    <svg viewBox={d.viewBox.join(" ")} className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {d.steps.flat().map((p, i) =>
        p.dot ? <path key={i} d={p.d} fill="#1D2939" /> : <path key={i} d={p.d} fill="none" stroke="#1D2939" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />,
      )}
    </svg>
  );
}
