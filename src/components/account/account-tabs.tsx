"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/account", label: "Overview" },
  { href: "/account/downloads", label: "Downloads" },
  { href: "/account/saved", label: "Saved" },
  { href: "/account/children", label: "Children" },
  { href: "/account/billing", label: "Billing" },
  { href: "/account/settings", label: "Settings" },
];

export function AccountTabsActive() {
  return <AccountTabs pathname={usePathname()} />;
}

export function AccountTabs({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="My account" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="border-edge flex min-w-max gap-1 border-b-2">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-0.5 flex min-h-11 items-center border-b-[3px] px-4 font-semibold ${active ? "border-crayon text-crayon" : "text-pencil hover:text-ink border-transparent"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
