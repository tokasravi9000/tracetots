import Link from "next/link";
import { renderSvg } from "@/lib/sheets/render-svg";
import { buildMathsSheet } from "@/lib/sheets/maths-sheet";
import { LEVEL_INFO, OPERATION_INFO, type Level, type Operation } from "@/lib/maths/generate";
import { andika } from "@/lib/fonts";

export type Sample = { op: Operation; level: Level; seed: number; words?: boolean; tables?: number[] };

/** The maker link that opens exactly this sheet. */
export function makerHref({ op, level, seed, words, tables }: Sample) {
  const q = new URLSearchParams({ op, level: String(level), seed: String(seed) });
  if (words) q.set("words", "1");
  if (tables) q.set("tables", tables.join(","));
  return `/make/maths?${q}`;
}

/** Real sample sheets (drawn on the server from fixed seeds), each opening in the maker. */
export function MathsSamples({ samples }: { samples: Sample[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-3">
      {samples.map((s) => {
        const info = LEVEL_INFO[s.op][s.level];
        const vertical = info.layouts[0] === "vertical";
        const sheet = buildMathsSheet({
          parts: [{ op: s.op, level: s.level }],
          count: 10,
          tables: s.tables,
          wordProblems: Boolean(s.words),
          seed: s.seed,
          layout: vertical ? "vertical" : "horizontal",
          nameLine: true,
          language: "en",
          paper: "A4",
        }).pages[0]!;
        const name = `${OPERATION_INFO[s.op].name} level ${s.level}: ${info.label}${s.tables ? ` (tables ${s.tables.join(", ")})` : ""}`;
        return (
          <li key={`${s.level}-${s.seed}`}>
            <figure className="flex flex-col gap-2">
              <div
                role="img"
                aria-label={`Sample ${name.toLowerCase()} worksheet`}
                className={`paper overflow-hidden [&>svg]:h-auto [&>svg]:w-full ${andika.className}`}
                dangerouslySetInnerHTML={{ __html: renderSvg(sheet, { fontFamily: andika.style.fontFamily, pixelWidth: 420 }) }}
              />
              <figcaption className="flex flex-col gap-1">
                <span className="font-semibold">{name}</span>
                <Link href={makerHref(s)} className="text-crayon font-semibold underline underline-offset-2">
                  Make this sheet
                </Link>
              </figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
