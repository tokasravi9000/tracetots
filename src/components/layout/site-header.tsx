import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { MainNav, MainNavLinks, MobileMenu } from "./main-nav";
import { MobileAccountLinks, UserNav } from "./user-nav";
import { RegionSwitcher } from "@/components/region/region-switcher";
import { getFestivalLinks } from "@/lib/festivals/queries";
import { FestivalBanner } from "./festival-banner";
import { HeaderSearch } from "@/components/search/header-search";

export function SiteHeader() {
  return (
    <header className="border-edge bg-sheet relative border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <Suspense fallback={<MainNavLinks />}>
          <MainNavWithFestivals />
        </Suspense>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Suspense fallback={<div className="size-11" aria-hidden="true" />}>
            <HeaderSearch />
          </Suspense>
          {/* On phones the region switcher lives in the menu (no room in the bar). */}
          <div className="hidden sm:block">
            <RegionSwitcher />
          </div>
          {/* Reads the session, so it streams in without blocking the rest of the page. */}
          <Suspense fallback={<div className="h-11 w-20" aria-hidden="true" />}>
            <UserNav />
          </Suspense>
          <Suspense>
            <MobileMenuWithFestivals>
              <Suspense>
                <MobileAccountLinks />
              </Suspense>
            </MobileMenuWithFestivals>
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** The menus with the festival that is on now (Christmas…), read on the server (cached). */
async function MainNavWithFestivals() {
  return <MainNav festivals={await getFestivalLinks()} />;
}

async function MobileMenuWithFestivals({ children }: { children: React.ReactNode }) {
  return <MobileMenu festivals={await getFestivalLinks()}>{children}</MobileMenu>;
}

/** Banner under the header for each festival that is on now (none outside festival dates). */
export async function FestivalBanners() {
  return (await getFestivalLinks()).map((f) => <FestivalBanner key={f.slug} festival={f} />);
}
