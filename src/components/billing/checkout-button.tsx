"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startCheckoutAction } from "@/lib/billing/actions";
import { Button } from "@/components/ui/button";
import { REGIONS, REGION_FOR_CURRENCY, type Currency, type RegionCode } from "@/config/regions";
import { setRegionAction } from "@/lib/region/actions";
import { writeRegionCookie } from "@/components/region/use-region";

type Props = {
  label: string;
  payload:
    | { kind: "subscription"; plan: "PREMIUM" | "SCHOOL"; interval: "month" | "year"; currency: Currency; schoolId?: string }
    | { kind: "pack"; packId: string; currency: Currency };
  /** Where to come back to after signing in. */
  returnTo: string;
  variant?: "primary" | "secondary";
  className?: string;
};

/** Starts a Stripe/Razorpay checkout. Access is unlocked later by the webhook, never here. */
export function CheckoutButton({ label, payload, returnTo, variant = "primary", className }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [mismatch, setMismatch] = useState<{ region: RegionCode; price: string }>();
  const run = (confirmBilling?: boolean) =>
    start(async () => {
      setError(undefined);
      setMismatch(undefined);
      const r = await startCheckoutAction({ ...payload, confirmBilling });
      if (r.ok) window.location.assign(r.url);
      else if (r.needsLogin) router.push(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
      else {
        setError(r.message);
        setMismatch(r.mismatch);
      }
    });
  const shown = REGIONS[REGION_FOR_CURRENCY[payload.currency]];
  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant={variant}
        pending={pending}
        className={className}
        onClick={() => run()}
      >
        {label}
      </Button>
      {error && mismatch ? (
        <div role="alert" className="border-edge bg-tint-counting flex flex-col gap-2 rounded-lg border-2 p-3">
          <p className="font-semibold">{error}</p>
          <p>
            Your local price: <strong>{mismatch.price}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                writeRegionCookie(mismatch.region);
                start(async () => {
                  await setRegionAction(mismatch.region);
                  setError(undefined);
                  setMismatch(undefined);
                });
              }}
            >
              Show {REGIONS[mismatch.region].short} prices
            </Button>
            {payload.currency !== "INR" ? (
              <button type="button" onClick={() => run(true)} className="text-crayon min-h-11 px-2 font-semibold underline">
                My billing address is in {shown.name === "Europe" ? "the EU" : shown.name === "United States" ? "the USA" : shown.name}
              </button>
            ) : null}
          </div>
        </div>
      ) : error ? (
        <p role="alert" className="text-[0.95rem] font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
