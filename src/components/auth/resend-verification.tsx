"use client";

import { useState, useTransition } from "react";
import { resendVerificationAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function ResendVerification({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string>();

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant="secondary"
        pending={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await resendVerificationAction({ email });
            setStatus(result.ok ? "Done. We’ve sent a new link." : result.message);
          })
        }
      >
        Send the link again
      </Button>
      <p role="status" className="text-pencil text-[0.95rem]">
        {status}
      </p>
    </div>
  );
}
