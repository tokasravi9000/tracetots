import Link from "next/link";
import { GLYPHS } from "@/lib/sheets/glyphs";

/** Mark: a school-print "t" on handwriting lines, with the margin line. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  const t = GLYPHS.t!;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="0.5" y="0.5" width="39" height="39" rx="8" fill="#fff" stroke="#dce3ec" />
      <line x1="9" y1="3" x2="9" y2="37" stroke="#d93b30" strokeWidth="1.2" />
      <line x1="4" y1="9" x2="36" y2="9" stroke="#9dbbea" strokeWidth="1" />
      <line x1="4" y1="20" x2="36" y2="20" stroke="#9dbbea" strokeWidth="1" strokeDasharray="2 2" />
      <line x1="4" y1="31" x2="36" y2="31" stroke="#9dbbea" strokeWidth="1.2" />
      <path
        d={t.d}
        transform="translate(15 5.5) scale(0.255)"
        fill="none"
        stroke="#1f4fd1"
        strokeWidth={11}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 rounded-md" aria-label="TraceTots home">
      <LogoMark />
      <span className="font-display text-ink text-[1.45rem] font-bold tracking-tight">
        Trace<span className="text-crayon">Tots</span>
      </span>
    </Link>
  );
}
