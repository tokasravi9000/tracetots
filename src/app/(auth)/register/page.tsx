import type { Metadata } from "next";
import { Suspense } from "react";
import { SwitchLink } from "@/components/auth/switch-link";
import { AuthCard } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { RegisterForm } from "@/components/auth/register-form";
import { googleAuthEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Create a free account" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create a free account"
      intro="Free for parents and teachers. You’ll need an account to download sheets."
    >
      {googleAuthEnabled ? (
        <>
          <Suspense>
            <GoogleButton label="Sign up with Google" />
          </Suspense>
          <OrDivider />
        </>
      ) : null}
      <Suspense>
        <RegisterForm />
      </Suspense>
      <p className="text-pencil mt-6">
        Already have an account?{" "}
        <Suspense fallback="Sign in">
          <SwitchLink href="/login">Sign in</SwitchLink>
        </Suspense>
      </p>
    </AuthCard>
  );
}
