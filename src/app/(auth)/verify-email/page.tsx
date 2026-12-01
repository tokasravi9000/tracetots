import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { Alert } from "@/components/ui/alert";
import { safeCallbackUrl } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <AuthCard title="Confirm your email" intro="One tap and your account is ready.">
      <Suspense>
        <VerifyGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function VerifyGate({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const { token, next } = await searchParams;
  if (typeof token !== "string" || token.length < 10) {
    return <Alert tone="error">This link isn’t complete. Please open the link from your email again.</Alert>;
  }
  const back = safeCallbackUrl(next, "");
  return <VerifyEmailForm token={token} next={back || undefined} />;
}
