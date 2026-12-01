import Image from "next/image";
import Link from "next/link";
import { GradeName, Sp } from "@/components/region/regional-text";
import type { getSkillSections } from "@/lib/skills/queries";

type Section = Awaited<ReturnType<typeof getSkillSections>>[number];

/** Section tiles: a real sheet, the name, ages (local class names) and how many sheets. */
export function SkillTiles({ sections, limit }: { sections: Section[]; limit?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {sections.slice(0, limit).map((s) => (
        <li key={s.slug}>
          <Link href={`/skills/${s.slug}`} className="group flex h-full flex-col gap-2">
            <div className="bg-tint-colouring rounded-md p-2">
              {s.cover ? (
                <Image src={`/api/previews/${s.cover.id}`} alt="" width={s.cover.previewWidth} height={s.cover.previewHeight} sizes="(min-width:1024px) 18vw, 45vw" className="border-edge h-auto w-full border bg-white shadow-[2px_2px_0_0_var(--color-edge)] transition-transform group-hover:-translate-y-0.5" />
              ) : (
                <div className="aspect-[0.7] bg-white" />
              )}
            </div>
            <span className="font-display group-hover:text-crayon text-[1.08rem] leading-snug font-semibold">
              <Sp>{s.name}</Sp>
            </span>
            <span className="text-pencil text-[0.9rem]">
              {s.ages.map((a, i) => (
                <span key={a}>
                  {i ? ", " : ""}
                  <GradeName slug={a} fallback={`age ${a.replace("-", "–")}`} />
                </span>
              ))}{" "}
              · {s.count} sheets
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
