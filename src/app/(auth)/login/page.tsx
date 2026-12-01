import type { Metadata } from "next";
import { Suspense } from "react";
import { SwitchLink } from "@/components/auth/switch-link";
import { AuthCard } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { googleAuthEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <AuthCard title="Sign in" intro="Welcome back. Sign in to download sheets and see your saved ones.">
      {googleAuthEnabled ? (
        <>
          <Suspense>
            <GoogleButton />
          </Suspense>
          <OrDivider />
        </>
      ) : null}
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="text-pencil mt-6">
        New here?{" "}
        <Suspense fallback="Create a free account">
          <SwitchLink href="/register">Create a free account</SwitchLink>
        </Suspense>
      </p>
    </AuthCard>
  );
}
