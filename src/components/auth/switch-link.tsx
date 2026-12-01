"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

/** Link between sign-in and register that keeps ?callbackUrl. */
export function SwitchLink({ href, children }: { href: "/login" | "/register"; children: React.ReactNode }) {
  const callbackUrl = useSearchParams().get("callbackUrl");
  const target = callbackUrl ? `${href}?callbackUrl=${encodeURIComponent(callbackUrl)}` : href;
  return (
    <Link href={target} className="text-crayon font-semibold underline underline-offset-2">
      {children}
    </Link>
  );
}
