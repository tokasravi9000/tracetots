"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { runAgentNowAction } from "@/lib/agents/actions";
import { Button } from "@/components/ui/button";

export function RunNowButton({ agent, disabled }: { agent: string; disabled?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        type="button"
        variant="secondary"
        pending={pending}
        disabled={disabled}
        className="min-h-9 px-3 text-[0.95rem]"
        onClick={() =>
          start(async () => {
            setMsg(undefined);
            const r = await runAgentNowAction(agent);
            if (r.runId) router.push(`/admin/agents/runs/${r.runId}`);
            else setMsg(r.message);
          })
        }
      >
        Run now
      </Button>
      {msg ? <span className="text-[0.85rem] text-danger">{msg}</span> : null}
    </span>
  );
}

/** Refreshes the page every 2 s while a run is still going. */
export function LiveRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => router.refresh(), 2000);
    return () => window.clearInterval(id);
  }, [active, router]);
  return null;
}
