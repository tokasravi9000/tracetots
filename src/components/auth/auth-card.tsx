import type { ReactNode } from "react";

/** A single sheet of paper with the margin line: used for all account screens. */
export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-14">
      <div className="paper relative px-5 py-7 sm:px-9 sm:py-9">
        <h1 className="text-[2rem] leading-[1.45] sm:text-[2.3rem]">
          <span className="ruled ruled-inline">{title}</span>
        </h1>
        {intro ? <div className="text-pencil mt-3">{intro}</div> : null}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
