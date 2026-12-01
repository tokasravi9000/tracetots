"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "tt-cookie-notice";
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) === "ok";
  } catch {
    return false;
  }
}

/**
 * We only use essential cookies (sign-in), which don't need consent under GDPR,
 * so this is a notice, not a consent wall.
 */
export function CookieNotice() {
  const dismissed = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => true, // server: render nothing
  );

  if (dismissed) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "ok");
    } catch {}
    listeners.forEach((l) => l());
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="border-edge bg-sheet fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-lg border p-4 shadow-[3px_3px_0_0_var(--color-edge)] sm:inset-x-6"
    >
      <p className="text-[0.98rem]">
        We only use cookies that keep you signed in. No ads and no tracking.{" "}
        <Link href="/cookies" className="text-crayon font-semibold underline underline-offset-2">
          About cookies
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="bg-crayon font-display hover:bg-crayon-dark mt-3 min-h-11 rounded-lg px-5 font-semibold text-white"
      >
        OK, got it
      </button>
    </div>
  );
}
