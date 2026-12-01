import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { ActivationWait } from "@/components/billing/activation-wait";
import { getCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <AuthCard title="Thank you!">
      <Suspense>
        <Wait searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Wait({ searchParams }: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/account/billing");
  const sp = await searchParams;
  const kind = sp.kind === "pack" ? "pack" : "subscription";
  const packId = typeof sp.pack === "string" && /^[a-z0-9]{10,40}$/.test(sp.pack) ? sp.pack : undefined;
  // If the webhook was already faster than the browser, the waiter finishes at once.
  return <ActivationWait kind={kind} packId={packId} />;
}
