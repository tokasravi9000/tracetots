"use client";

import { useState, useTransition } from "react";
import { confirmEmailChangeAction } from "@/lib/account/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function ConfirmEmailForm({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message?: string }>();
  if (result?.ok) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="success" title="Email changed">
          Please sign in again with your new email.
        </Alert>
        <ButtonLink href="/login" className="w-full">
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
        onClick={() => start(async () => setResult(await confirmEmailChangeAction(token)))}
      >
        Confirm new email
      </Button>
    </div>
  );
}
