"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readConsent, setConsent, subscribeConsent } from "@/lib/analytics/consent";

/**
 * Asks once whether analytics cookies may be used (needed in the UK and EU).
 * Sign-in and region cookies are essential and don't need a choice.
 */
export function CookieNotice() {
  const decided = useSyncExternalStore(
    subscribeConsent,
    () => readConsent() !== null,
    () => true, // server: render nothing
  );
  if (decided) return null;

  return (
    <div
      role="region"
      aria-label="Cookie choice"
      className="border-edge bg-sheet fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-lg border p-4 shadow-[3px_3px_0_0_var(--color-edge)] sm:inset-x-6"
    >
      <p className="text-[0.98rem]">
        We use cookies to keep you signed in. With your OK, we also use Google Analytics cookies to see which pages
        help families. No ads.{" "}
        <Link href="/cookies" className="text-crayon font-semibold underline underline-offset-2">
          About cookies
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="bg-crayon font-display hover:bg-crayon-dark min-h-11 rounded-lg px-5 font-semibold text-white"
        >
          Allow analytics
        </button>
        <button
          type="button"
          onClick={() => setConsent("denied")}
          className="border-edge bg-sheet text-ink hover:border-ink/30 font-display min-h-11 rounded-lg border-2 px-5 font-semibold"
        >
          Only essential
        </button>
      </div>
    </div>
  );
}

/** "Change my choice" on the cookies page: clears it so the banner asks again. */
export function CookieChoice() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  return (
    <p>
      Your choice: <strong>{consent === "granted" ? "analytics allowed" : consent === "denied" ? "only essential" : "not chosen yet"}</strong>.{" "}
      {consent ? (
        <button type="button" onClick={() => setConsent(null)} className="text-crayon font-semibold underline underline-offset-2">
          Change my choice
        </button>
      ) : null}
    </p>
  );
}
