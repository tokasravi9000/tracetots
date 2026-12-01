import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { isAuthTokenValid } from "@/lib/auth/tokens";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard title="Choose a new password">
      <Suspense fallback={<p className="text-pencil">Checking your link…</p>}>
        <ResetGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetGate({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !(await isAuthTokenValid(token, "RESET_PASSWORD"))) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="error" title="This link has expired">
          Reset links work for 1 hour and only once. Please ask for a new one.
        </Alert>
        <ButtonLink href="/forgot-password">Send a new link</ButtonLink>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}
