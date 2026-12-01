"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteChildAction, saveChildAction } from "@/lib/account/children-actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Child = { id: string; nickname: string | null; grade: string };
const GRADES = [
  ["3-4", "Age 3–4 (Nursery)"],
  ["4-5", "Age 4–5 (LKG)"],
  ["5-6", "Age 5–6 (UKG)"],
] as const;

function ChildForm({ child, pending, onSave }: { child?: Child; pending: boolean; onSave: (form: HTMLFormElement, id?: string) => void }) {
  return (
    <form
      className="paper grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(e.currentTarget, child?.id);
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`nick-${child?.id ?? "new"}`} className="font-semibold">
          First name or nickname <span className="font-normal text-pencil">(optional)</span>
        </label>
        <input id={`nick-${child?.id ?? "new"}`} name="nickname" defaultValue={child?.nickname ?? ""} maxLength={30} autoComplete="off" placeholder="e.g. Little one" className="min-h-12 rounded-lg border-2 border-edge px-3" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`grade-${child?.id ?? "new"}`} className="font-semibold">
          Age group
        </label>
        <select id={`grade-${child?.id ?? "new"}`} name="grade" defaultValue={child?.grade ?? "4-5"} className="min-h-12 rounded-lg border-2 border-edge bg-sheet px-3">
          {GRADES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" pending={pending}>
        {child ? "Save" : "Add child"}
      </Button>
    </form>
  );
}

export function ChildrenManager({ items, max, premium }: { items: Child[]; max: number; premium: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [editing, setEditing] = useState<string | "new" | null>(items.length ? null : "new");

  const save = (form: HTMLFormElement, id?: string) =>
    start(async () => {
      const data = new FormData(form);
      const r = await saveChildAction({ id, nickname: String(data.get("nickname") ?? ""), grade: String(data.get("grade") ?? "") });
      if (!r.ok) return setMessage(r.message);
      setMessage(undefined);
      setEditing(null);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <ul className="flex flex-col gap-3">
        {items.map((c) =>
          editing === c.id ? (
            <li key={c.id}>
              <ChildForm child={c} pending={pending} onSave={save} />
            </li>
          ) : (
            <li key={c.id} className="paper flex flex-wrap items-center justify-between gap-3 p-4">
              <span>
                <span className="font-display text-[1.2rem] font-semibold">{c.nickname || "Your child"}</span>{" "}
                <span className="text-pencil">· {GRADES.find((g) => g[0] === c.grade)?.[1]}</span>
              </span>
              <span className="flex gap-3">
                <button type="button" onClick={() => setEditing(c.id)} className="font-semibold text-crayon underline">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => start(async () => { await deleteChildAction(c.id); router.refresh(); })}
                  className="font-semibold text-danger underline"
                  aria-label={`Remove ${c.nickname || "this child"}`}
                >
                  Remove
                </button>
              </span>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <ChildForm pending={pending} onSave={save} />
      ) : items.length < max ? (
        <Button type="button" variant="secondary" className="self-start" onClick={() => setEditing("new")}>
          Add a child
        </Button>
      ) : (
        <p className="text-pencil">
          {premium ? `You’ve added the most children for your plan (${max}).` : (
            <>
              The free plan has 1 child profile.{" "}
              <Link href="/pricing" className="font-semibold text-crayon underline">
                Premium allows up to 4
              </Link>
              .
            </>
          )}
        </p>
      )}
    </div>
  );
}
