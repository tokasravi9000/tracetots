"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { nameStripDoc } from "@/lib/sheets/templates";
import { renderSvg } from "@/lib/sheets/render-svg";

/**
 * Hero demo: type a name and it appears on handwriting lines, solid then dashed.
 * "Make name sheet" passes the name in the URL #hash, which browsers never send to the server.
 */
export function NameDemo({ fontFamily }: { fontFamily: string }) {
  const router = useRouter();
  const id = useId();
  const [name, setName] = useState("");
  const svg = useMemo(() => {
    const doc = nameStripDoc(name || "Aarav");
    return renderSvg(doc, { fontFamily, pixelWidth: Math.round(doc.width * 1.5) });
  }, [name, fontFamily]);

  return (
    <form
      className="paper flex flex-col gap-4 p-4 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/make/name-tracing${name.trim() ? `#name=${encodeURIComponent(name.trim())}` : ""}`);
      }}
    >
      <div
        role="img"
        aria-label={`The name ${name || "Aarav"} on handwriting lines, ready to trace`}
        className="[&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="font-semibold">
          Type your child’s first name
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 20))}
            placeholder="Aarav"
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            className="border-edge bg-sheet placeholder:text-pencil/60 hover:border-ink/30 focus-visible:border-crayon min-h-12 flex-1 rounded-lg border-2 px-3.5 text-[1.2rem] font-semibold outline-none placeholder:font-normal focus-visible:outline-offset-0"
          />
          <button
            type="submit"
            className="bg-crayon font-display hover:bg-crayon-dark min-h-12 rounded-lg px-5 text-[1.05rem] font-semibold whitespace-nowrap text-white"
          >
            Make name sheet
          </button>
        </div>
        <p className="text-pencil text-[0.92rem]">We never save the name. It only draws the sheet.</p>
      </div>
    </form>
  );
}
