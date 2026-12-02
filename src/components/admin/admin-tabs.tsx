"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Stats", exact: true },
  { href: "/admin/worksheets", label: "Worksheets" },
  { href: "/admin/worksheets/new", label: "Upload", exact: true },
  { href: "/admin/review", label: "Review queue" },
  { href: "/admin/generate", label: "Generate" },
  { href: "/admin/billing", label: "Billing" },
  { href: "/admin/prices", label: "Plans & prices" },
  { href: "/admin/packs", label: "Packs" },
  { href: "/admin/supplies", label: "Supplies" },
  { href: "/admin/hindi", label: "Hindi" },
  { href: "/admin/drawings", label: "Drawings" },
  { href: "/admin/parents", label: "Parent Corner" },
  { href: "/admin/agents", label: "Agents" },
  { href: "/admin/docs", label: "Docs" },
];

/** Uses the current URL to mark the active tab. Render inside <Suspense>. */
export function AdminTabsActive({ pending }: { pending?: number }) {
  return <AdminTabs pending={pending} pathname={usePathname()} />;
}

export function AdminTabs({ pending, pathname = "" }: { pending?: number; pathname?: string }) {
  return (
    // Wraps onto more lines instead of scrolling sideways, so every section is always visible.
    <nav aria-label="Admin" className="border-edge border-b-2 pb-3">
      <ul className="flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const active = t.exact
            ? pathname === t.href
            : pathname.startsWith(t.href) && pathname !== "/admin/worksheets/new";
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 rounded-full border-2 px-3.5 text-[0.92rem] font-semibold whitespace-nowrap ${active ? "border-crayon bg-crayon text-white" : "border-edge bg-sheet text-ink hover:border-crayon hover:text-crayon"}`}
              >
                {t.label}
                {t.href === "/admin/review" && pending ? (
                  <span className="bg-margin rounded-full px-2 text-[0.8rem] text-white">{pending}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
