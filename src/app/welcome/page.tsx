import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { WelcomeForm } from "@/components/auth/welcome-form";
import { getCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

/** Shown once after a first Google sign-in: confirm adult + parent/teacher. */
export default function WelcomePage() {
  return (
    <AuthCard title="Welcome to TraceTots" intro="Just two quick questions before you start.">
      <Suspense>
        <WelcomeGate />
      </Suspense>
    </AuthCard>
  );
}

async function WelcomeGate() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.adultConfirmedAt) redirect("/");
  return <WelcomeForm />;
}
