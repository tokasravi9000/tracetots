import type { ReactNode } from "react";
import { DraftBanner } from "./draft-banner";

/** Long-form text pages (legal, about). Readable line length, ruled title. */
export function ProsePage({
  title,
  updated,
  draft,
  children,
}: {
  title: string;
  updated?: string;
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {draft ? <DraftBanner /> : null}
      <h1 className="text-[2.2rem] leading-[1.45]">
        <span className="ruled ruled-inline">{title}</span>
      </h1>
      {updated ? <p className="text-pencil mt-2">Last updated {updated}</p> : null}
      <div className="[&_a]:text-crayon mt-8 flex flex-col gap-4 [&_a]:font-semibold [&_a]:underline [&_h2]:mt-6 [&_h2]:text-[1.4rem] [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </article>
  );
}
