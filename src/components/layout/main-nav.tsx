"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACTIVITY_NAV, AGE_NAV, BROWSE_NAV, MAIN_NAV, MAKE_NAV } from "@/lib/content/nav";
import { NavDropdown, dropdownLink } from "./nav-dropdown";
import { GradeName, Sp } from "@/components/region/regional-text";
import { RegionSwitcher } from "@/components/region/region-switcher";
import { useRegion } from "@/components/region/use-region";
import { showsHindi } from "@/lib/region";
import type { FestivalLink } from "@/config/festivals";

/** Drops India-only items (Hindi) for visitors outside India. */
function useVisible<T extends object>(items: readonly T[]) {
  const hindi = showsHindi(useRegion());
  return items.filter((i) => hindi || !("indiaOnly" in i));
}

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const PRIMARY =
  "text-ink hover:text-crayon aria-[current=page]:text-crayon flex min-h-11 items-center rounded-md px-1.5 text-[0.9rem] font-semibold whitespace-nowrap xl:px-2.5 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8";

/**
 * Desktop bar: two menus and two links, so it fits from 1024 px.
 * Everything else lives in the menus, the mobile menu and the footer.
 * `pathname` is optional so a static version can render while the URL is unknown.
 */
export function MainNavLinks({ pathname = "", festivals = [] }: { pathname?: string; festivals?: FestivalLink[] }) {
  const here = (href: string) => (isActive(pathname, href) ? ("page" as const) : undefined);
  const browse = useVisible(BROWSE_NAV);
  const inWorksheets = [...BROWSE_NAV, ...AGE_NAV, ...ACTIVITY_NAV].some(
    (i) => i.href !== "/workbooks" && i.href !== "/parents" && isActive(pathname, i.href),
  );
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-0.5 xl:gap-1">
        <li>
          <NavDropdown
            pathname={pathname}
            label="Worksheets"
            active={inWorksheets}
            panelClass="w-[min(44rem,calc(100vw-2rem))] grid grid-cols-3 gap-4 p-3"
          >
            <Column title="Browse">
              {festivals.map((f) => (
                <Link key={f.slug} href={f.href} aria-current={here(f.href)} className={dropdownLink}>
                  <span className="flex items-center gap-1.5">
                    <FestivalIcon src={f.icon} />
                    {f.label} printables
                  </span>
                  <span className="text-pencil text-[0.85rem] font-normal">
                    {f.total.toLocaleString("en-GB")} free sheets
                  </span>
                </Link>
              ))}
              {browse.map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={pathname === i.href ? "page" : undefined}
                  className={dropdownLink}
                >
                  {i.label}
                  <span className="text-pencil text-[0.85rem] font-normal">{i.sub}</span>
                </Link>
              ))}
            </Column>
            <Column title="By age">
              {AGE_NAV.map((i) => (
                <Link key={i.href} href={i.href} aria-current={here(i.href)} className={dropdownLink}>
                  {i.label}
                  <span className="text-pencil text-[0.85rem] font-normal">
                    <GradeName slug={i.href.split("/").pop()!} fallback={i.sub} />
                  </span>
                </Link>
              ))}
            </Column>
            <Column title="By activity">
              {ACTIVITY_NAV.map((i) => (
                <Link key={i.href} href={i.href} aria-current={here(i.href)} className={dropdownLink}>
                  <Sp>{i.label}</Sp>
                </Link>
              ))}
            </Column>
          </NavDropdown>
        </li>
        {/* Festival on now (Christmas…): only while its dates are on. From 1280 px: below that the bar
            is full, and the banner and the Worksheets menu show it. */}
        {festivals.map((f) => (
          <li key={f.slug} className="hidden xl:block">
            <Link href={f.href} aria-current={here(f.href)} className={`${PRIMARY} gap-1.5`}>
              <FestivalIcon src={f.icon} />
              <span className="bg-highlight/70 rounded px-1">{f.label}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/workbooks" aria-current={here("/workbooks")} className={PRIMARY}>
            Workbooks
          </Link>
        </li>
        <li>
          <NavDropdown
            pathname={pathname}
            label="Make a sheet"
            active={MAKE_NAV.some((i) => isActive(pathname, i.href))}
            panelClass="w-72"
          >
            {MAKE_NAV.map((i) => (
              <Link key={i.href} href={i.href} aria-current={here(i.href)} className={dropdownLink}>
                {i.label}
                <span className="text-pencil text-[0.85rem] font-normal">{i.sub}</span>
              </Link>
            ))}
          </NavDropdown>
        </li>
        {/* No room below 1280 px (search button), or beside a festival link: then it is in the Worksheets menu. */}
        <li className={festivals.length ? "hidden" : "hidden xl:block"}>
          <Link href="/parents" aria-current={here("/parents")} className={PRIMARY}>
            Parent Corner
          </Link>
        </li>
        <li>
          <Link href="/pricing" aria-current={here("/pricing")} className={PRIMARY}>
            Pricing
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** The festival's first picture, as a small menu icon (decoration). */
function FestivalIcon({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- tiny static line-art SVG
  return <img src={src} alt="" width={20} height={20} className="size-5 shrink-0" />;
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-pencil mb-1 px-2 text-[0.85rem]">{title}</p>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

export function MainNav({ festivals }: { festivals?: FestivalLink[] }) {
  return <MainNavLinks pathname={usePathname()} festivals={festivals} />;
}

/** Mobile menu: a full-width panel under the header. Closes on navigation and Escape. */
export function MobileMenu({ children, festivals = [] }: { children?: React.ReactNode; festivals?: FestivalLink[] }) {
  const pathname = usePathname();
  const main = useVisible(MAIN_NAV);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);

  // Close when the route changes (adjusting state during render, as React recommends).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const link =
    "flex min-h-11 items-center rounded-md px-2 font-semibold hover:text-crayon aria-[current=page]:text-crayon";

  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="border-edge flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 font-semibold"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        Menu
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="border-edge bg-sheet absolute inset-x-0 top-16 z-30 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b px-4 pb-6 shadow-[0_6px_0_0_var(--color-edge)]"
      >
        <nav aria-label="Menu" className="grid gap-6 pt-4 sm:grid-cols-2">
          {festivals.length ? (
            <MenuGroup title="On now">
              {festivals.map((f) => (
                <Link
                  key={f.slug}
                  href={f.href}
                  aria-current={isActive(pathname, f.href) ? "page" : undefined}
                  className={`${link} gap-2`}
                >
                  <FestivalIcon src={f.icon} />
                  {f.label} printables
                  <span className="text-pencil font-normal">· {f.total.toLocaleString("en-GB")}</span>
                </Link>
              ))}
            </MenuGroup>
          ) : null}
          <MenuGroup title="Browse">
            {main.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={link}
              >
                {item.label}
              </Link>
            ))}
          </MenuGroup>
          <MenuGroup title="By age">
            {AGE_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`${link} flex-col items-start justify-center py-1`}
              >
                {item.label}
                <span className="text-pencil text-[0.9rem] font-normal">
                  <GradeName slug={item.href.split("/").pop()!} fallback={item.sub} />
                </span>
              </Link>
            ))}
          </MenuGroup>
          <MenuGroup title="By activity">
            {ACTIVITY_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={link}
              >
                <Sp>{item.label}</Sp>
              </Link>
            ))}
          </MenuGroup>
          {children ? <MenuGroup title="Account">{children}</MenuGroup> : null}
          <MenuGroup title="Region">
            <div className="px-2 py-1">
              <RegionSwitcher placement="menu" />
            </div>
          </MenuGroup>
        </nav>
      </div>
    </div>
  );
}

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-pencil mb-1 px-2 text-[0.9rem]">{title}</p>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}
