import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Payment cancelled", robots: { index: false } };

export default function CancelPage() {
  return (
    <AuthCard title="No payment taken" intro="You left the payment page, so nothing was charged.">
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/pricing">Back to plans</ButtonLink>
        <Link href="/worksheets" className="self-center font-semibold text-crayon underline">
          Keep browsing free sheets
        </Link>
      </div>
    </AuthCard>
  );
}
