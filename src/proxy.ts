import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { REGION_AUTO_COOKIE, REGION_COOKIE, detectRegion, parseRegion, regionCookieOptions, regionFromCountry, requestCountry } from "@/lib/region";

/**
 * Region from the visitor's location: UK → GBP, EU → EUR, India → INR, anywhere else → USD.
 * - First visit: detect it and save it in a cookie, marked "auto".
 * - Later visits: while it is still "auto", follow the location (e.g. a first guess made
 *   from the browser language is corrected once the host sends a country).
 * - A region the visitor picked (switcher) or saved in their profile is never overridden.
 * The cookie is also added to this request, so the page already uses it.
 */
function next(req: NextRequest) {
  const country = requestCountry((n) => req.headers.get(n));
  const saved = req.cookies.get(REGION_COOKIE)?.value;
  let code;
  if (!saved) {
    const legacy = req.cookies.get("tt-currency")?.value;
    code = detectRegion({ country, legacyCurrency: legacy, acceptLanguage: req.headers.get("accept-language") });
    // The old currency switch was a manual choice; everything else is automatic.
    return withRegion(req, code, !parseRegion(legacy));
  }
  if (req.cookies.get(REGION_AUTO_COOKIE)?.value === "1" && country) {
    code = regionFromCountry(country);
    if (code !== parseRegion(saved)) return withRegion(req, code, true);
  }
  return NextResponse.next();
}

function withRegion(req: NextRequest, code: string, auto: boolean) {
  req.cookies.set(REGION_COOKIE, code);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set(REGION_COOKIE, code, regionCookieOptions);
  if (auto) res.cookies.set(REGION_AUTO_COOKIE, "1", regionCookieOptions);
  return res;
}

/**
 * Fast, optimistic route protection (reads the JWT only, no database).
 * The authoritative checks live in src/lib/auth/dal.ts.
 */
const PROTECTED = ["/account", "/admin"];

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isProtected && !user) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }
  if (user && !user.adultConfirmed && pathname !== "/welcome") {
    return NextResponse.redirect(new URL("/welcome", req.nextUrl));
  }
  if (pathname.startsWith("/admin") && user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }
  return next(req);
});

export const config = {
  // Everything except static files, images and the auth/file APIs.
  matcher: ["/((?!api|_next/static|_next/image|tinymce/|favicon.ico|robots.txt|ads.txt|sitemap.xml).*)"],
};
