"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-16 sm:py-24">
      <h1 className="text-[2rem] leading-[1.45]">
        <span className="ruled ruled-inline">Oops, something went wrong</span>
      </h1>
      <p className="text-pencil text-[1.1rem]">
        Sorry about that. Please try again. If it keeps happening, let us know and we’ll fix it.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="bg-crayon font-display hover:bg-crayon-dark min-h-11 rounded-lg px-5 font-semibold text-white"
        >
          Try again
        </button>
        <Link href="/" className="text-crayon font-semibold underline underline-offset-2">
          Go to the home page
        </Link>
      </div>
      {error.digest ? <p className="text-pencil text-[0.9rem]">Error code: {error.digest}</p> : null}
    </div>
  );
}
