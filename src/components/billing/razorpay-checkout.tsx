"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";

type Props = { keyId: string; subscriptionId?: string; orderId?: string; packId?: string; amount?: number; email: string; name: string | null; description: string };
type RazorpayCtor = new (opts: object) => { open: () => void };

/** Opens Razorpay Checkout. On success we go to /checkout/success, which waits for the webhook. */
export function RazorpayCheckout({ keyId, subscriptionId, orderId, packId, amount, email, name, description }: Props) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const kind = subscriptionId ? "subscription" : "pack";
  const open = () => {
    const Razorpay = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
    if (!Razorpay) return;
    new Razorpay({
      key: keyId,
      ...(subscriptionId ? { subscription_id: subscriptionId } : { order_id: orderId, amount, currency: "INR" }),
      name: "TraceTots",
      description,
      prefill: { email, name: name ?? undefined },
      theme: { color: "#1F4FD1" },
      handler: () => router.push(`/checkout/success?provider=razorpay&kind=${kind}${packId ? `&pack=${packId}` : ""}`),
      modal: { ondismiss: () => router.push(`/checkout/cancel?kind=${kind}`) },
    }).open();
  };
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" onLoad={() => { setReady(true); open(); }} />
      <button type="button" disabled={!ready} onClick={open} className="min-h-11 rounded-lg bg-crayon px-5 font-display font-semibold text-white disabled:opacity-60">
        {ready ? "Open payment window" : "Loading Razorpay…"}
      </button>
    </>
  );
}
