"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { spell } from "@/lib/region";
import { useRegion } from "@/components/region/use-region";
import type { SuggestResponse } from "@/app/api/search/suggest/route";

type Option = {
  key: string;
  href: string;
  label: string;
  sub?: string;
  thumb?: string;
  group: "Pages" | "Worksheets" | "";
};

const searchHref = (q: string) => (q.trim() ? `/worksheets?q=${encodeURIComponent(q.trim())}` : "/worksheets");

/**
 * Search box with suggestions while you type (an ARIA combobox): pages and sheets from
 * /api/search/suggest, then "Search all worksheets for …". Enter with nothing chosen opens the
 * library search. The text is only sent to our own server, which does not store it.
 */
export function SearchBox({
  placeholder = "Search worksheets: letter A, snowman, counting…",
  size = "large",
  autoFocus = false,
  embedded = false,
  defaultValue = "",
  label,
  onClose,
}: {
  placeholder?: string;
  size?: "large" | "compact";
  autoFocus?: boolean;
  /**
   * Inside another form (the library filters): no form of its own, the input is that form's `q`,
   * so Enter and "Search" submit it together with the chosen filters.
   */
  embedded?: boolean;
  defaultValue?: string;
  /** A visible label above the box; without it the label is for screen readers only. */
  label?: string;
  /** Called after choosing something, or Escape on an empty box (the header search closes). */
  onClose?: () => void;
}) {
  const router = useRouter();
  const region = useRegion();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [result, setResult] = useState<{ q: string; data: SuggestResponse } | null>(null);
  const query = q.trim();

  // One request per pause in typing; a newer search cancels the older one.
  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((r) => (r.ok ? (r.json() as Promise<SuggestResponse>) : null))
        .then((data) => data && setResult({ q: query, data }))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const data = result && result.q === query && query.length >= 2 ? result.data : null;
  const options: Option[] = data
    ? [
        ...data.pages.map((p) => ({
          key: `p${p.href}`,
          href: p.href,
          label: spell(p.label, region),
          sub: spell(p.sub, region),
          group: "Pages" as const,
        })),
        ...data.sheets.map((s) => ({
          key: `s${s.id}`,
          href: `/worksheet/${s.slug}`,
          label: s.language === "en" ? spell(s.title, region) : s.title,
          sub: spell(s.sub, region),
          thumb: `/api/previews/${s.id}`,
          group: "Worksheets" as const,
        })),
        {
          key: "all",
          href: searchHref(query),
          label: embedded ? `Search for “${query}”` : `Search all worksheets for “${query}”`,
          group: "" as const,
        },
      ]
    : [];
  const showList = open && options.length > 0;
  const optionId = (i: number) => `${id}-opt-${i}`;

  function go(href: string, key?: string) {
    setOpen(false);
    setActive(-1);
    // In the library, "Search for …" keeps the chosen filters: submit the surrounding form.
    if (embedded && key === "all" && input.current?.form) input.current.form.requestSubmit();
    else router.push(href);
    onClose?.();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && options.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp" && options.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      if (showList) setOpen(false);
      else if (q) setQ("");
      else onClose?.();
    } else if (e.key === "Enter" && showList && active >= 0) {
      e.preventDefault();
      go(options[active]!.href, options[active]!.key);
    }
  }

  const large = size === "large";
  const Box = embedded ? "div" : "form";
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {label ? (
        <label htmlFor={`${id}-q`} className="mb-1.5 block font-semibold">
          {label}
        </label>
      ) : null}
      <Box
        {...(embedded
          ? {}
          : {
              role: "search",
              action: "/worksheets",
              onSubmit: (e: React.FormEvent) => {
                e.preventDefault();
                go(searchHref(q));
              },
            })}
        className={`border-edge bg-sheet focus-within:border-ink flex items-center gap-2 rounded-xl border-2 shadow-[3px_3px_0_0_var(--color-edge)] ${large ? "p-1.5 pl-4" : "p-1 pl-3"}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="text-pencil size-5 shrink-0"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        {label ? null : (
          <label htmlFor={`${id}-q`} className="sr-only">
            Search worksheets
          </label>
        )}
        <input
          ref={input}
          id={`${id}-q`}
          name="q"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
          maxLength={80}
          value={q}
          placeholder={placeholder}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          // The whole box shows focus (its border darkens), so no blue ring on the text itself.
          style={{ outline: "none" }}
          className={`placeholder:text-pencil/75 min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden ${large ? "min-h-12 text-[1.15rem]" : "min-h-10 text-[1rem]"}`}
        />
        <button
          type="submit"
          className={`bg-crayon font-display hover:bg-crayon-dark shrink-0 rounded-lg font-semibold text-white ${large ? "min-h-12 px-5 text-[1.05rem]" : "min-h-10 px-4"}`}
        >
          Search
        </button>
      </Box>

      <p className="sr-only" aria-live="polite">
        {showList ? `${options.length - 1} suggestions. Use the up and down arrows to choose.` : ""}
      </p>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label="Suggestions"
        hidden={!showList}
        onMouseDown={(e) => e.preventDefault()} // keep focus in the box while clicking
        className="border-edge bg-sheet absolute inset-x-0 top-full z-40 mt-2 max-h-[min(70vh,34rem)] overflow-y-auto rounded-xl border-2 p-1.5 shadow-[3px_3px_0_0_var(--color-edge)]"
      >
        {options.map((o, i) => (
          <li key={o.key} role="presentation">
            {o.group && o.group !== options[i - 1]?.group ? (
              <p className="text-pencil px-3 pt-2 pb-1 text-[0.85rem]" aria-hidden="true">
                {o.group}
              </p>
            ) : null}
            <Link
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              href={o.href}
              onClick={(e) => {
                if (embedded && o.key === "all") {
                  e.preventDefault();
                  go(o.href, o.key);
                  return;
                }
                setOpen(false);
                onClose?.();
              }}
              onMouseMove={() => setActive(i)}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-1.5 ${i === active ? "bg-tint-tracing" : ""} ${o.key === "all" ? "text-crayon mt-1 font-semibold" : ""}`}
            >
              {o.thumb ? (
                <Image
                  src={o.thumb}
                  alt=""
                  width={34}
                  height={48}
                  sizes="34px"
                  className="border-edge h-12 w-[34px] shrink-0 border bg-white object-cover object-top"
                />
              ) : null}
              <span className="min-w-0">
                <span className="block truncate font-semibold">{o.label}</span>
                {o.sub ? <span className="text-pencil block truncate text-[0.9rem]">{o.sub}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
