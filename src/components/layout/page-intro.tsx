import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { href: string; label: string };

/** Page title with optional breadcrumbs and intro text. Uses the ruled heading motif. */
export function PageIntro({ title, intro, crumbs }: { title: ReactNode; intro?: ReactNode; crumbs?: Crumb[] }) {
  return (
    <header className="pt-8 pb-6 sm:pt-12">
      {crumbs?.length ? (
        <nav aria-label="Breadcrumb" className="text-pencil mb-4 text-[0.95rem]">
          <ol className="flex flex-wrap gap-1.5">
            {crumbs.map((c) => (
              <li key={c.href} className="after:ml-1.5 after:content-['/'] last:after:content-none">
                <Link href={c.href} className="hover:text-crayon hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <h1 className="text-[2.1rem] leading-[1.45] sm:text-[2.8rem]">
        <span className="ruled ruled-inline">{title}</span>
      </h1>
      {intro ? <div className="text-pencil mt-3 max-w-2xl text-[1.1rem]">{intro}</div> : null}
    </header>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}
