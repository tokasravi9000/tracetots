"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginAction } from "@/lib/auth/actions";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "./form-utils";
import { ResendVerification } from "./resend-verification";

// Messages for errors Auth.js puts in the URL (e.g. after a Google sign-in problem).
const URL_ERRORS: Record<string, string> = {
  AccessDenied: "We couldn’t sign you in with that Google account. Please make sure its email is verified.",
  OAuthAccountNotLinked: "This email is already used with another sign-in method. Sign in with your password instead.",
  Configuration: "Sign-in is not set up correctly. Please try again later.",
};

export function LoginForm() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? undefined;
  const urlError = params.get("error");
  const notice = params.get("notice");

  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | undefined>(
    urlError ? (URL_ERRORS[urlError] ?? "We couldn’t sign you in. Please try again.") : undefined,
  );
  const [unverifiedEmail, setUnverifiedEmail] = useState<string>();
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((data) =>
    startTransition(async () => {
      setMessage(undefined);
      setUnverifiedEmail(undefined);
      const result = await loginAction(data, callbackUrl);
      if (result.ok) return; // redirected by the server
      if (result.unverified) setUnverifiedEmail(data.email);
      setMessage(applyServerErrors(form, result));
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {notice === "password-changed" && !message ? (
        <Alert tone="success" title="Password changed">
          Please sign in with your new password. We’ve signed you out everywhere else too.
        </Alert>
      ) : null}
      {message ? (
        <Alert tone="error">
          {message}
          {unverifiedEmail ? (
            <div className="mt-3">
              <ResendVerification email={unverifiedEmail} />
            </div>
          ) : null}
        </Alert>
      ) : null}
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <div className="flex flex-col gap-1.5">
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <Link
          href="/forgot-password"
          className="text-crayon self-start text-[0.95rem] font-semibold underline-offset-2 hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
      <Button type="submit" pending={pending} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
