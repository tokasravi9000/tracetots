import { GLYPHS } from "@/lib/sheets/glyphs";

/** A digit drawn with the worksheet stroke alphabet, dashed, with a start dot. */
export function TracedNumber({ n }: { n: number }) {
  const g = GLYPHS[String(n)]!;
  const start = /^M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/.exec(g.d);
  return (
    <svg viewBox={`-14 -14 ${g.w + 28} 128`} className="h-14 w-auto" aria-hidden="true">
      <line x1="-14" y1="0" x2={g.w + 14} y2="0" stroke="#9dbbea" strokeWidth="2" />
      <line x1="-14" y1="50" x2={g.w + 14} y2="50" stroke="#9dbbea" strokeWidth="2" strokeDasharray="6 5" />
      <line x1="-14" y1="100" x2={g.w + 14} y2="100" stroke="#9dbbea" strokeWidth="2.5" />
      <path d={g.d} fill="none" stroke="#1f4fd1" strokeWidth="7" strokeLinecap="round" strokeDasharray="9 11" />
      {start ? <circle cx={start[1]} cy={start[2]} r="7" fill="#2e9e5b" /> : null}
    </svg>
  );
}
