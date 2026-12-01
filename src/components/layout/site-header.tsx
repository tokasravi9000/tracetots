import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { MainNav, MainNavLinks, MobileMenu } from "./main-nav";
import { MobileAccountLinks, UserNav } from "./user-nav";
import { RegionSwitcher } from "@/components/region/region-switcher";

export function SiteHeader() {
  return (
    <header className="border-edge bg-sheet relative border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <Suspense fallback={<MainNavLinks />}>
          <MainNav />
        </Suspense>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* On phones the region switcher lives in the menu (no room in the bar). */}
          <div className="hidden sm:block">
            <RegionSwitcher />
          </div>
          {/* Reads the session, so it streams in without blocking the rest of the page. */}
          <Suspense fallback={<div className="h-11 w-20" aria-hidden="true" />}>
            <UserNav />
          </Suspense>
          <Suspense>
            <MobileMenu>
              <Suspense>
                <MobileAccountLinks />
              </Suspense>
            </MobileMenu>
          </Suspense>
        </div>
      </div>
    </header>
  );
}
