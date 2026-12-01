import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-16 sm:py-24">
      <p className="font-display text-crayon text-[4rem] leading-none font-bold">
        <span className="ruled">404</span>
      </p>
      <h1 className="text-[2rem]">This page has wandered off</h1>
      <p className="text-pencil text-[1.1rem]">
        The link may be old, or the sheet may have moved. Let’s find you something to print.
      </p>
      <form action="/worksheets" className="flex w-full flex-col gap-2 sm:flex-row">
        <label htmlFor="nf-q" className="sr-only">
          Search worksheets
        </label>
        <input
          id="nf-q"
          name="q"
          type="search"
          placeholder="Search, e.g. letter A"
          className="border-edge bg-sheet hover:border-ink/30 focus-visible:border-crayon min-h-12 flex-1 rounded-lg border-2 px-3.5"
        />
        <button
          type="submit"
          className="bg-crayon font-display hover:bg-crayon-dark min-h-12 rounded-lg px-5 font-semibold text-white"
        >
          Search
        </button>
      </form>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/worksheets" variant="secondary">
          Browse all worksheets
        </ButtonLink>
        <Link href="/" className="text-crayon self-center font-semibold underline underline-offset-2">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
