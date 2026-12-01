import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { FOOTER_NAV } from "@/lib/content/nav";
import { RegionSwitcher } from "@/components/region/region-switcher";
import { Sp } from "@/components/region/regional-text";
import { IndiaOnly } from "@/components/region/india-only";

export function SiteFooter() {
  return (
    <footer className="border-edge bg-sheet mt-20 border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-[1.3rem] font-bold">
              Trace<span className="text-crayon">Tots</span>
            </span>
          </div>
          <p className="text-pencil max-w-xs">
            Printable worksheets for ages 3 to 6. No ads and no trackers. Some supply links earn us a small commission.
          </p>
          <div className="flex items-center gap-2">
            <span className="text-pencil">Region:</span>
            <RegionSwitcher placement="footer" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-4">
          {FOOTER_NAV.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-display text-[1.1rem] font-semibold">{group.title}</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {group.links.map((l) => {
                  const item = (
                    <li key={l.href}>
                      <Link href={l.href} className="text-pencil hover:text-crayon hover:underline">
                        <Sp>{l.label}</Sp>
                      </Link>
                    </li>
                  );
                  return "indiaOnly" in l ? <IndiaOnly key={l.href}>{item}</IndiaOnly> : item;
                })}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
