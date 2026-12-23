"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { FestivalLink } from "@/config/festivals";

/** Remembered per festival and year, so a closed Christmas banner comes back next Christmas. */
const storageKey = (slug: string) => `tt-festival-banner:${slug}:${new Date().getFullYear()}`;

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};
function isClosed(slug: string) {
  try {
    return localStorage.getItem(storageKey(slug)) === "1";
  } catch {
    return false; // storage blocked: just show it
  }
}
function close(slug: string) {
  try {
    localStorage.setItem(storageKey(slug), "1");
  } catch {
    /* storage blocked: it hides until the next page */
  }
  listeners.forEach((fn) => fn());
}

/** Slim "Christmas printables are here" bar under the header while a festival is on. */
export function FestivalBanner({ festival }: { festival: FestivalLink }) {
  const pathname = usePathname();
  const closed = useSyncExternalStore(
    subscribe,
    () => isClosed(festival.slug),
    () => false,
  );
  // Not in the admin, and not on the festival's own pages (they already say it).
  if (closed || pathname.startsWith("/admin") || pathname.startsWith(festival.href)) return null;
  return (
    <div className="border-edge bg-highlight/35 border-b">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6">
        <p className="flex min-w-0 items-center gap-2 text-[0.95rem]">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static line-art SVG */}
          <img src={festival.icon} alt="" width={22} height={22} className="size-[22px] shrink-0" />
          <span>
            {festival.banner}{" "}
            <Link href={festival.href} className="text-crayon font-semibold underline underline-offset-2">
              {festival.total.toLocaleString("en-GB")} free sheets →
            </Link>
          </span>
        </p>
        <button
          type="button"
          onClick={() => close(festival.slug)}
          aria-label={`Hide the ${festival.label} message`}
          className="hover:bg-sheet flex size-11 shrink-0 items-center justify-center rounded-md"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
