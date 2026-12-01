import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { RazorpayCheckout } from "@/components/billing/razorpay-checkout";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth/dal";
import { env } from "@/lib/env";
import { razorpayCheckoutTarget } from "@/lib/payments/razorpay";

export const metadata: Metadata = { title: "Pay with Razorpay", robots: { index: false } };

export default function RazorpayPage({ searchParams }: PageProps<"/checkout/razorpay">) {
  return (
    <AuthCard title="Complete your payment" intro="UPI, cards and netbanking, securely with Razorpay.">
      <Suspense>
        <Pay searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Pay({ searchParams }: Pick<PageProps<"/checkout/razorpay">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/pricing");
  const sp = await searchParams;
  const sub = typeof sp.subscription === "string" && /^sub_\w+$/.test(sp.subscription) ? sp.subscription : undefined;
  const order = typeof sp.order === "string" && /^order_\w+$/.test(sp.order) ? sp.order : undefined;
  if ((!sub && !order) || !env.RAZORPAY_KEY_ID) return <Alert tone="error">This payment link isn’t valid.</Alert>;
  // Make sure this subscription/order was created for the signed-in user.
  const target = await razorpayCheckoutTarget(sub ? "subscription" : "order", (sub ?? order)!).catch(() => null);
  if (!target || target.userId !== user.id) return <Alert tone="error">This payment link isn’t valid.</Alert>;
  return (
    <RazorpayCheckout
      keyId={env.RAZORPAY_KEY_ID}
      subscriptionId={sub}
      orderId={order}
      packId={target.packId}
      amount={"amount" in target ? target.amount : undefined}
      email={user.email}
      name={user.name}
      description={sub ? "TraceTots subscription" : "TraceTots pack"}
    />
  );
}
