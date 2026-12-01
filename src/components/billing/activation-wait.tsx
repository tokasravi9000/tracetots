"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Status = { plan: string; premium: boolean; ownedPackIds: string[] };

/**
 * After the payment page we wait for the provider's webhook to confirm the payment.
 * We never unlock anything because the browser came back to this page.
 */
export function ActivationWait({ kind, packId }: { kind: "subscription" | "pack"; packId?: string }) {
  const [state, setState] = useState<"waiting" | "done" | "slow">("waiting");
  useEffect(() => {
    let stop = false;
    const started = Date.now();
    (async () => {
      while (!stop) {
        const res = await fetch("/api/billing/status", { cache: "no-store" }).catch(() => null);
        const s = res?.ok ? ((await res.json()) as Status) : null;
        if (s && (kind === "subscription" ? s.premium : packId ? s.ownedPackIds.includes(packId) || s.premium : false)) return setState("done");
        if (Date.now() - started > 60_000) return setState("slow");
        await new Promise((r) => setTimeout(r, 2000));
      }
    })();
    return () => {
      stop = true;
    };
  }, [kind, packId]);

  if (state === "done") {
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="text-[1.2rem] font-semibold text-success">All set! {kind === "pack" ? "Your pack is ready." : "Premium is on."}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={kind === "pack" ? "/account/billing" : "/worksheets"} className="rounded-lg bg-crayon px-5 py-2.5 font-display font-semibold text-white">
            {kind === "pack" ? "Go to my packs" : "Start browsing"}
          </Link>
          <Link href="/account/billing" className="self-center font-semibold text-crayon underline">
            See billing
          </Link>
        </div>
      </div>
    );
  }
  if (state === "slow") {
    return (
      <p role="status">
        Your payment is still being confirmed. This sometimes takes a few minutes (for example with UPI). We’ll email you as soon as it’s done, and you can
        check <Link href="/account/billing" className="font-semibold text-crayon underline">Billing</Link> any time.
      </p>
    );
  }
  return (
    <p role="status" className="flex items-center gap-3">
      <span aria-hidden="true" className="inline-block size-5 rounded-full border-4 border-ruling border-t-crayon motion-safe:animate-spin" />
      Confirming your payment with the bank… this usually takes a few seconds.
    </p>
  );
}
