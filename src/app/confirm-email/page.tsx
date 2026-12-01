import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ConfirmEmailForm } from "@/components/account/confirm-email-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Confirm new email", robots: { index: false } };

export default function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  return (
    <AuthCard title="Confirm your new email">
      <Suspense>
        <Gate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Gate({ searchParams }: Pick<PageProps<"/confirm-email">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 10) {
    return <Alert tone="error">This link isn’t complete. Please open the link from your email again.</Alert>;
  }
  return <ConfirmEmailForm token={token} />;
}
