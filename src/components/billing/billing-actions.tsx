"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelSubscriptionAction, openBillingPortalAction } from "@/lib/billing/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function BillingActions({ provider, cancelAtPeriodEnd }: { provider: string; cancelAtPeriodEnd: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  return (
    <div className="flex flex-col gap-3">
      {message ? <Alert tone={message.ok ? "success" : "error"}>{message.text}</Alert> : null}
      <div className="flex flex-wrap gap-3">
        {provider === "STRIPE" ? (
          <Button type="button" pending={pending} onClick={() => start(async () => { const r = await openBillingPortalAction(); if (r.ok) window.location.assign(r.url); else setMessage({ ok: false, text: r.message }); })}>
            Manage billing (change plan, card, invoices, cancel)
          </Button>
        ) : null}
        {provider !== "MANUAL" && !cancelAtPeriodEnd ? (
          confirming ? (
            <>
              <Button type="button" variant="danger" pending={pending} onClick={() => start(async () => { const r = await cancelSubscriptionAction(); setMessage({ ok: r.ok, text: r.message }); setConfirming(false); router.refresh(); })}>
                Yes, cancel at the end of this period
              </Button>
              <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>
                Keep my plan
              </Button>
            </>
          ) : (
            <Button type="button" variant="secondary" onClick={() => setConfirming(true)}>
              Cancel plan
            </Button>
          )
        ) : null}
      </div>
    </div>
  );
}
