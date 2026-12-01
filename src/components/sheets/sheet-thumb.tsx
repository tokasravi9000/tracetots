import Image from "next/image";
import Link from "next/link";
import type { WorksheetCard } from "@/lib/worksheets/queries";
import { AgeLabel, Sp } from "@/components/region/regional-text";

export const TINT_BG: Record<string, string> = {
  tracing: "bg-tint-tracing",
  colouring: "bg-tint-colouring",
  counting: "bg-tint-counting",
  puzzles: "bg-tint-puzzles",
};

/** A worksheet thumbnail: the real sheet on a pale activity tint, title and age underneath. */
export function SheetThumb({ sheet, priority, href }: { sheet: WorksheetCard; priority?: boolean; href?: string }) {
  return (
    <Link href={href ?? `/worksheet/${sheet.slug}`} className="group flex flex-col gap-2.5 rounded-md">
      <div className={`relative rounded-md p-2 transition-colors sm:p-3 ${TINT_BG[sheet.tint] ?? "bg-tint-tracing"}`}>
        {sheet.isPremium ? (
          <span className="absolute top-0 left-0 z-10 -translate-y-1/3 rounded-full bg-ink px-2.5 py-0.5 text-[0.8rem] font-bold text-white shadow-[1px_1px_0_0_var(--color-edge)]">
            ★ Premium
          </span>
        ) : null}
        {sheet.isNew ? (
          <span className="bg-highlight text-ink absolute top-0 right-0 z-10 -translate-y-1/3 rounded-full px-2.5 py-0.5 text-[0.82rem] font-bold shadow-[1px_1px_0_0_var(--color-edge)]">
            New
          </span>
        ) : null}
        <Image
          src={`/api/previews/${sheet.id}`}
          alt=""
          width={sheet.previewWidth}
          height={sheet.previewHeight}
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          unoptimized={sheet.previewKey.endsWith(".svg")}
          preload={priority}
          className="border-edge h-auto w-full border bg-white shadow-[2px_2px_0_0_var(--color-edge)] transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"
        />
      </div>
      <span>
        <span
          lang={sheet.language !== "en" ? sheet.language : undefined}
          className="font-display group-hover:text-crayon block text-[1.08rem] leading-snug font-semibold group-hover:underline group-hover:underline-offset-2"
        >
          {sheet.language === "en" ? <Sp>{sheet.title}</Sp> : sheet.title}
        </span>
        {sheet.subtitle ? (
          <span className="block text-[0.95rem] leading-snug">
            <Sp>{sheet.subtitle}</Sp>
          </span>
        ) : null}
        <span className="text-pencil text-[0.95rem]">
          <Sp>{sheet.sectionName ?? sheet.categoryName}</Sp>
          {sheet.ageLabel ? (
            <>
              {" · "}
              <AgeLabel label={sheet.ageLabel} />
            </>
          ) : null}
        </span>
      </span>
    </Link>
  );
}

export function SheetGrid({ sheets, priorityCount = 0 }: { sheets: WorksheetCard[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {sheets.map((sheet, i) => (
        <li key={sheet.id}>
          <SheetThumb sheet={sheet} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

export function SheetGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex flex-col gap-2.5">
          <div className="bg-edge/50 aspect-[1/1.414] rounded-md" />
          <div className="bg-edge/60 h-4 w-3/4 rounded" />
        </li>
      ))}
    </ul>
  );
}
