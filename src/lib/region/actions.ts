"use server";

import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { REGIONS } from "@/config/regions";
import { REGION_AUTO_COOKIE, REGION_COOKIE, isRegionCode } from "./index";
import { LEGACY_CURRENCY_COOKIE, regionCookieOptions } from "./server";

/**
 * Region switcher. Saves the cookie and, for signed-in users, the profile (region and
 * default paper size). Setting a cookie in a server action re-renders the current page,
 * so prices update without leaving it.
 */
export async function setRegionAction(code: unknown): Promise<{ ok: boolean }> {
  if (!isRegionCode(code)) return { ok: false };
  const jar = await cookies();
  jar.set(REGION_COOKIE, code, regionCookieOptions);
  jar.delete(LEGACY_CURRENCY_COOKIE);
  // A picked region stays, wherever the visitor browses from.
  jar.delete(REGION_AUTO_COOKIE);
  const session = await auth();
  if (session?.user?.id) {
    await db.user.update({ where: { id: session.user.id }, data: { region: code, paperSize: REGIONS[code].paper } });
  }
  return { ok: true };
}
