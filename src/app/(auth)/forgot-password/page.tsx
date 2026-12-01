import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Forgot your password?" intro="Type your email and we’ll send you a link to choose a new one.">
      <ForgotPasswordForm />
      <p className="text-pencil mt-6">
        Remembered it?{" "}
        <Link href="/login" className="text-crayon font-semibold underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
