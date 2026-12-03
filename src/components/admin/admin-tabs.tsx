"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Stats", exact: true },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/worksheets", label: "Worksheets" },
  { href: "/admin/worksheets/new", label: "Upload", exact: true },
  { href: "/admin/review", label: "Review queue" },
  { href: "/admin/generate", label: "Generate" },
  { href: "/admin/billing", label: "Billing" },
  { href: "/admin/prices", label: "Prices" },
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
    // One line. Compact enough that every section fits on laptop and desktop screens;
    // on small screens the bar scrolls sideways.
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="border-edge flex min-w-max border-b-2">
        {TABS.map((t) => {
          const active = t.exact
            ? pathname === t.href
            : pathname.startsWith(t.href) && pathname !== "/admin/worksheets/new";
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-0.5 flex min-h-11 items-center gap-1.5 border-b-[3px] px-[5px] text-[0.82rem] font-semibold whitespace-nowrap xl:px-2 xl:text-[0.85rem] ${active ? "border-crayon text-crayon" : "text-pencil hover:text-ink border-transparent"}`}
              >
                {t.label}
                {t.href === "/admin/review" && pending ? (
                  <span className="bg-margin rounded-full px-1.5 text-[0.75rem] text-white">{pending}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
