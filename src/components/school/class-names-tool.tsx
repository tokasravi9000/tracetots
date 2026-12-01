"use client";

import { useMemo, useState } from "react";
import { nameTracingSheet } from "@/lib/sheets/templates";
import { SheetPreview } from "@/components/makers/sheet-preview";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

const MAX = 40;

/** Reads names from a CSV in the browser: first column, header row skipped if it says "name". */
function namesFromCsv(text: string) {
  const rows = text.split(/\r?\n/).map((r) => r.split(/[,;\t]/)[0]!.replace(/^"|"$/g, "").trim()).filter(Boolean);
  if (rows[0] && /name/i.test(rows[0])) rows.shift();
  return rows;
}

export function ClassNamesTool({ fontFamily }: { fontFamily: string }) {
  const [text, setText] = useState("");
  const [size, setSize] = useState<"small" | "medium" | "large">("medium");
  const [paper, setPaper] = useState<"A4" | "LETTER">("A4");
  const [state, setState] = useState<{ tone: "success" | "error"; text: string }>();
  const [busy, setBusy] = useState(false);
  const names = useMemo(() => text.split(/\r?\n/).map((n) => n.trim()).filter(Boolean), [text]);
  const preview = useMemo(() => nameTracingSheet(paper, names[0] ?? "Name", { size, rows: 6, letterCase: "as-typed" }), [paper, names, size]);

  async function download() {
    setBusy(true);
    setState(undefined);
    try {
      const res = await fetch("/api/school/class-names", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: names.slice(0, MAX), size, rows: 6, letterCase: "as-typed", paper }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Something went wrong.");
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: "tracetots-class-names.pdf" });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState({ tone: "success", text: `Done: ${res.headers.get("X-Pages")} pages, one for each child.` });
    } catch (e) {
      setState({ tone: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="class-names" className="font-semibold">
            Children’s first names, one per line (up to {MAX})
          </label>
          <textarea id="class-names" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Aarav\nMia\nZoe"} className="rounded-lg border-2 border-edge bg-sheet px-3 py-2 font-mono" />
          <p className="text-[0.95rem] text-pencil">
            {names.length} {names.length === 1 ? "name" : "names"}. Names are only used to make the PDF. We don’t save them.
          </p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">…or upload a CSV file</span>
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setText(namesFromCsv(await f.text()).slice(0, MAX).join("\n"));
            }}
            className="rounded-lg border-2 border-dashed border-edge bg-paper p-3"
          />
        </label>
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">Letter size</span>
            <select value={size} onChange={(e) => setSize(e.target.value as typeof size)} className="min-h-11 rounded-lg border-2 border-edge bg-sheet px-2">
              <option value="large">Big (3–4)</option>
              <option value="medium">Medium (4–5)</option>
              <option value="small">Small (5–6)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold">Paper</span>
            <select value={paper} onChange={(e) => setPaper(e.target.value as typeof paper)} className="min-h-11 rounded-lg border-2 border-edge bg-sheet px-2">
              <option value="A4">A4</option>
              <option value="LETTER">US Letter</option>
            </select>
          </label>
        </div>
        <Button type="button" pending={busy} disabled={!names.length} onClick={download} className="self-start">
          Make class PDF ({Math.min(names.length, MAX)} pages)
        </Button>
        {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}
      </div>
      <div>
        <p className="mb-2 font-semibold">Preview of the first page</p>
        <SheetPreview doc={preview} fontFamily={fontFamily} label="Preview of the first name sheet" />
      </div>
    </div>
  );
}
