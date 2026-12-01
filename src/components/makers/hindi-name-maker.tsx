"use client";

import { useEffect, useRef, useState } from "react";
import { suggestions, isLatin } from "@/lib/hindi/transliterate";
import { Button } from "@/components/ui/button";
import { usePdfDownload } from "./use-pdf-download";
import { DownloadStatus } from "./name-maker";

type Size = "small" | "medium" | "large";
type Paper = "A4" | "LETTER";

const KEYS = {
  vowels: ["अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ए", "ऐ", "ओ", "औ"],
  consonants: "क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ श्र".split(" "),
  matras: ["ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ", "ं", "ँ", "ः", "्"],
};
const MATRA_HINT: Record<string, string> = { "्": "halant (joins letters)", "ं": "bindu", "ँ": "chandrabindu", "ः": "visarga" };

/**
 * Hindi name tracing maker: type in Devanagari, use the on-screen keyboard, or type in
 * English and pick a Hindi spelling. The name is only used to draw the sheet; never saved.
 */
export function HindiNameMaker() {
  const [name, setName] = useState("");
  const [latin, setLatin] = useState("");
  const [size, setSize] = useState<Size>("medium");
  const [rows, setRows] = useState(4);
  const [maxRows, setMaxRows] = useState(6);
  const [paper, setPaper] = useState<Paper>("A4");
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const { state, download } = usePdfDownload("/api/make/hindi-name", "tracetots-hindi-name-sheet.pdf");
  const ideas = latin ? suggestions(latin) : [];

  // Server preview (Devanagari needs HarfBuzz shaping), debounced.
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/make/hindi-name/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() || "नाम", size, rows, paper }),
          signal: ctrl.signal,
        });
        if (!res.ok) return setError(((await res.json().catch(() => ({}))) as { error?: string }).error);
        setError(undefined);
        setMaxRows(Number(res.headers.get("X-Max-Rows")) || 6);
        setSvg(await res.text());
      } catch {
        /* aborted */
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [name, size, rows, paper]);

  const insert = (text: string) => {
    const el = input.current;
    const at = el?.selectionStart ?? name.length;
    const end = el?.selectionEnd ?? at;
    const next = (name.slice(0, at) + text + name.slice(end)).slice(0, 20);
    setName(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + text.length, at + text.length);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return setError("Type a first name.");
          download({ name, size, rows: Math.min(rows, maxRows), paper });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="hi-latin" className="font-semibold">
            Type the name in English
          </label>
          <input
            id="hi-latin"
            value={latin}
            onChange={(e) => {
              const v = e.target.value.slice(0, 30);
              setLatin(v);
              const best = suggestions(v)[0];
              if (best) setName(best.slice(0, 20));
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. aarav"
            className="border-edge bg-sheet min-h-12 rounded-lg border-2 px-3 text-[1.1rem]"
          />
          {ideas.length ? (
            <div className="flex flex-wrap items-center gap-2" aria-label="Hindi spellings">
              <span className="text-pencil text-[0.95rem]">Pick the right spelling:</span>
              {ideas.map((s) => (
                <button
                  key={s}
                  type="button"
                  lang="hi"
                  aria-pressed={s === name}
                  onClick={() => setName(s)}
                  className="border-edge aria-pressed:border-crayon aria-pressed:bg-tint-tracing min-h-10 rounded-lg border-2 px-3 text-[1.25rem]"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="hi-name" className="font-semibold">
            Child’s first name in Hindi <span lang="hi">(हिंदी में नाम)</span>
          </label>
          <input
            id="hi-name"
            ref={input}
            lang="hi"
            value={name}
            onChange={(e) => {
              const v = e.target.value.slice(0, 20);
              if (isLatin(v)) {
                setError("Use the English box above for English letters.");
                return;
              }
              setName(v);
            }}
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            placeholder="आरव"
            aria-describedby="hi-name-hint"
            className="border-edge bg-sheet min-h-14 rounded-lg border-2 px-3 text-[1.6rem] font-semibold"
          />
          <p id="hi-name-hint" className="text-pencil text-[0.95rem]">
            We use the name only to draw the sheet. We never save it. Fix the spelling with the keyboard below.
          </p>
          {error ? <p className="text-danger font-semibold">{error}</p> : null}
        </div>

        <details className="paper p-4" open>
          <summary className="cursor-pointer font-semibold">
            Hindi keyboard <span lang="hi">(कीबोर्ड)</span>
          </summary>
          {(["vowels", "consonants", "matras"] as const).map((row) => (
            <div key={row} className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={row === "vowels" ? "Vowels (swar)" : row === "consonants" ? "Consonants (vyanjan)" : "Matras and marks"}>
              {KEYS[row].map((k) => (
                <button
                  key={k}
                  type="button"
                  lang="hi"
                  title={MATRA_HINT[k]}
                  aria-label={row === "matras" ? `${MATRA_HINT[k] ?? "matra"} ${k}` : k}
                  onClick={() => insert(k)}
                  className="border-edge bg-sheet hover:border-crayon min-h-11 min-w-11 rounded-md border-2 px-2 text-[1.3rem]"
                >
                  {row === "matras" ? `◌${k}` : k}
                </button>
              ))}
            </div>
          ))}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => insert(" ")}>Space</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const el = input.current;
                const at = el?.selectionStart ?? name.length;
                if (at > 0) setName(name.slice(0, at - 1) + name.slice(at));
              }}
            >
              ⌫ Delete
            </Button>
            <Button type="button" variant="secondary" onClick={() => { setName(""); setLatin(""); }}>Clear</Button>
          </div>
        </details>

        <Choice
          legend="Letter size"
          name="hi-size"
          value={size}
          onChange={(v) => setSize(v as Size)}
          options={[
            ["large", "Big (Nursery, 40 mm)"],
            ["medium", "Medium (LKG)"],
            ["small", "Small (UKG)"],
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="hi-rows" className="font-semibold">Lines on the sheet</label>
          <select id="hi-rows" value={Math.min(rows, maxRows)} onChange={(e) => setRows(Number(e.target.value))} className="border-edge bg-sheet min-h-12 max-w-xs rounded-lg border-2 px-3">
            {Array.from({ length: maxRows - 1 }, (_, i) => i + 2).map((n) => (
              <option key={n} value={n}>{n} lines</option>
            ))}
          </select>
        </div>
        <Choice legend="Paper size" name="hi-paper" value={paper} onChange={(v) => setPaper(v as Paper)} options={[["A4", "A4"], ["LETTER", "US Letter"]]} />
        <div className="flex flex-col gap-3">
          <Button type="submit" pending={state.status === "working"} className="self-start">
            Download Hindi name sheet
          </Button>
          <DownloadStatus state={state} returnTo="/make/name-tracing?script=hi" />
        </div>
      </form>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 font-semibold">Preview</p>
        <div
          role="img"
          aria-label="Preview of the Hindi name tracing sheet"
          className="border-edge overflow-hidden rounded-md border bg-white shadow-[3px_3px_0_0_var(--color-edge)] [&_svg]:h-auto [&_svg]:w-full"
          // Our own renderer's SVG: only paths and shapes, the name is drawn as outlines.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </div>
  );
}

/** Controlled segmented radio buttons (same look as OptionGroup). */
function Choice({ legend, name, value, onChange, options }: { legend: string; name: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className="border-edge bg-sheet text-ink hover:border-ink/30 has-[:checked]:border-crayon has-[:checked]:bg-tint-tracing has-[:checked]:text-crayon has-[:focus-visible]:outline-crayon min-h-11 cursor-pointer rounded-lg border-2 px-4 py-2 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2"
          >
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
