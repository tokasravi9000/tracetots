"use client";

import { useSyncExternalStore } from "react";
import type { RegionCode } from "@/config/regions";
import { REGION_COOKIE, parseRegion, regionCookieOptions } from "@/lib/region";

/**
 * The visitor's region, read from the tt-region cookie (set by proxy.ts on the first
 * visit). Server render and the first client render return null, so cached pages stay
 * the same for everyone; labels switch to the local names right after hydration.
 */
const listeners = new Set<() => void>();

function read(): RegionCode | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${REGION_COOKIE}=([^;]*)`));
  return parseRegion(m?.[1]);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useRegion(): RegionCode | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** Switches instantly on this page (the server action then saves it and refreshes prices). */
export function writeRegionCookie(code: RegionCode) {
  const o = regionCookieOptions;
  document.cookie = `${REGION_COOKIE}=${code}; path=${o.path}; max-age=${o.maxAge}; samesite=${o.sameSite}${o.secure ? "; secure" : ""}`;
  listeners.forEach((fn) => fn());
}
