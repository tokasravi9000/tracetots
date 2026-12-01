"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Action = (input: unknown) => Promise<{ ok: boolean; message?: string }>;

/**
 * Small admin form: turns the fields into an object and calls a server action.
 * `booleans` lists checkbox names (unchecked = false).
 */
export function ActionForm({ action, children, submitLabel, booleans = [], hidden, className = "grid gap-4 sm:grid-cols-2" }: {
  action: Action;
  children: ReactNode;
  submitLabel: string;
  booleans?: string[];
  hidden?: Record<string, string>;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<{ ok: boolean; message?: string }>();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data: Record<string, unknown> = { ...hidden };
        for (const [k, v] of new FormData(e.currentTarget).entries()) if (typeof v === "string") data[k] = v;
        for (const b of booleans) data[b] = data[b] === "on" || data[b] === "true";
        start(async () => {
          const r = await action(data);
          setM(r);
          if (r.ok) router.refresh();
        });
      }}
    >
      {m?.message ? (
        <div className="sm:col-span-2">
          <Alert tone={m.ok ? "success" : "error"}>{m.message}</Alert>
        </div>
      ) : null}
      {children}
      <div className="sm:col-span-2">
        <Button type="submit" pending={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function ActionButton({ action, args, label, confirm, variant = "secondary" }: { action: (...a: unknown[]) => Promise<{ ok: boolean; message?: string }>; args: unknown[]; label: string; confirm?: string; variant?: "secondary" | "danger" | "primary" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        type="button"
        variant={variant}
        pending={pending}
        className="min-h-9 px-3 text-[0.95rem]"
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => {
            const r = await action(...args);
            setMsg(r.message);
            router.refresh();
          });
        }}
      >
        {label}
      </Button>
      {msg ? <span className="text-[0.85rem] text-pencil">{msg}</span> : null}
    </span>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="font-semibold">{label}</span>
      {children}
    </label>
  );
}
