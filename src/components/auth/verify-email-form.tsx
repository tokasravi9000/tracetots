"use client";

import { useState, useTransition } from "react";
import { verifyEmailAction } from "@/lib/auth/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

/**
 * Verification happens on a button press (POST), not on page load, so email
 * scanners that open links automatically can't use up the token.
 */
export function VerifyEmailForm({ token, next }: { token: string; next?: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message?: string }>();

  if (result?.ok) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="success" title="Email confirmed">
          Thank you! Your account is ready.
        </Alert>
        <ButtonLink href={next ? `/login?callbackUrl=${encodeURIComponent(next)}` : "/login"} className="w-full">
          Sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {result?.message ? <Alert tone="error">{result.message}</Alert> : null}
      <Button
        type="button"
        pending={pending}
        className="w-full"
        onClick={() => startTransition(async () => setResult(await verifyEmailAction(token)))}
      >
        Confirm my email
      </Button>
    </div>
  );
}
