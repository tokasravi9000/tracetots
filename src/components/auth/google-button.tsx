"use client";

import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { googleSignInAction } from "@/lib/auth/actions";

/** "Continue with Google". Keeps ?callbackUrl so people return to the sheet they wanted. */
export function GoogleButton({ label = "Continue with Google" }: { label?: string }) {
  const callbackUrl = useSearchParams().get("callbackUrl") ?? undefined;
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(() => googleSignInAction(callbackUrl))}
      disabled={pending}
      className="border-edge bg-sheet text-ink hover:border-ink/30 flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border-2 px-4 font-semibold transition-colors disabled:opacity-60"
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"
        />
        <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
        <path
          fill="#EA4335"
          d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"
        />
      </svg>
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="text-pencil my-6 flex items-center gap-3" aria-hidden="true">
      <span className="border-ruling h-px flex-1 border-t border-dashed" />
      or
      <span className="border-ruling h-px flex-1 border-t border-dashed" />
    </div>
  );
}
