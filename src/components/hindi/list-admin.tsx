"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { publishReadyHindiAction, saveHindiConfigAction, saveListAction, setListReviewedAction } from "@/lib/hindi/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Msg = { ok: boolean; message?: string } | undefined;
const field = "min-h-11 rounded-lg border-2 border-edge bg-sheet px-3";

function Note({ m }: { m: Msg }) {
  return m?.message ? <Alert tone={m.ok ? "success" : "error"}>{m.message}</Alert> : null;
}

/** Review mark + JSON editor for one content list. */
export function ListCard({ listKey, label, reviewed, reviewedBy, reviewedAt, json, count }: { listKey: string; label: string; reviewed: boolean; reviewedBy: string | null; reviewedAt: string | null; json: string; count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Msg>();
  const [reviewer, setReviewer] = useState("");
  const [text, setText] = useState(json);
  const run = (fn: () => Promise<Msg>) => start(async () => { const r = await fn(); setM(r); if (r?.ok) router.refresh(); });
  return (
    <li className="paper flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[1.2rem]">{label}</h3>
          <p className="text-[0.9rem] text-pencil">{count} items · <code>{listKey}</code></p>
        </div>
        <span className={`rounded-full px-3 py-0.5 text-[0.9rem] font-semibold ${reviewed ? "bg-tint-counting text-success" : "bg-tint-puzzles text-danger"}`}>
          {reviewed ? `Reviewed by ${reviewedBy}` : "Not reviewed"}
        </span>
      </div>
      {reviewed && reviewedAt ? <p className="text-[0.9rem] text-pencil">on {new Date(reviewedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p> : null}
      <Note m={m} />
      {reviewed ? (
        <Button type="button" variant="secondary" pending={pending} className="self-start" onClick={() => run(() => setListReviewedAction({ key: listKey, reviewed: false }))}>
          Mark not reviewed
        </Button>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[0.95rem] font-semibold">Native Hindi speaker who checked it</span>
            <input value={reviewer} onChange={(e) => setReviewer(e.target.value)} placeholder="Name" className={field} />
          </label>
          <Button type="button" pending={pending} onClick={() => run(() => setListReviewedAction({ key: listKey, reviewed: true, reviewer }))}>
            Mark reviewed
          </Button>
        </div>
      )}
      <details>
        <summary className="cursor-pointer font-semibold text-crayon">See and edit the list (JSON)</summary>
        <p className="mt-2 text-[0.9rem] text-pencil">
          Words: <code>{'{"word": "…", "meaning": "…", "art": "theme/file" or null}'}</code>. Devanagari only inside Hindi text. Saving makes the list “not reviewed” again.
        </p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={16} spellCheck={false} lang="hi" className="mt-2 w-full rounded-lg border-2 border-edge bg-sheet p-3 font-mono text-[0.9rem]" />
        <Button type="button" variant="secondary" pending={pending} className="mt-2" onClick={() => run(() => saveListAction({ key: listKey, json: text }))}>
          Save list
        </Button>
      </details>
    </li>
  );
}

export function ConfigForm({ config }: { config: { includeRi: boolean; includeAnusvaraVisarga: boolean; includeConjuncts: boolean } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Msg>();
  const [c, setC] = useState(config);
  const box = (k: keyof typeof c, text: string) => (
    <label className="flex items-center gap-3">
      <input type="checkbox" checked={c[k]} onChange={() => setC({ ...c, [k]: !c[k] })} className="size-5 accent-crayon" />
      <span lang="hi">{text}</span>
    </label>
  );
  return (
    <div className="flex flex-col gap-3">
      <Note m={m} />
      {box("includeRi", "Include ऋ and the ृ matra")}
      {box("includeAnusvaraVisarga", "Include अं, अः and the ं ः marks")}
      {box("includeConjuncts", "Include क्ष, त्र, ज्ञ, श्र with the vyanjan")}
      <Button type="button" variant="secondary" pending={pending} className="self-start" onClick={() => start(async () => { const r = await saveHindiConfigAction(c); setM(r); router.refresh(); })}>
        Save syllabus
      </Button>
    </div>
  );
}

export function PublishReady({ ready }: { ready: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Msg>();
  return (
    <div className="flex flex-col gap-2">
      <Note m={m} />
      <Button type="button" pending={pending} disabled={!ready} className="self-start" onClick={() => {
        if (!window.confirm(`Publish ${ready} Hindi sheets? Their word lists are all marked reviewed.`)) return;
        start(async () => { const r = await publishReadyHindiAction(); setM(r); router.refresh(); });
      }}>
        Publish {ready} ready Hindi sheets
      </Button>
    </div>
  );
}
