"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordAction } from "@/lib/auth/actions";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validation/auth";
import { Field } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "./form-utils";

export function ResetPasswordForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const [done, setDone] = useState(false);
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((data) =>
    startTransition(async () => {
      setMessage(undefined);
      const result = await resetPasswordAction(data);
      if (result.ok) setDone(true);
      else setMessage(applyServerErrors(form, result));
    }),
  );

  if (done) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="success" title="Password changed">
          You can now sign in with your new password. We’ve signed you out on other devices.
        </Alert>
        <ButtonLink href="/login" className="w-full">
          Sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <input type="hidden" {...form.register("token")} />
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
      <Field
        label="Type it again"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...form.register("confirmPassword")}
      />
      <Button type="submit" pending={pending} className="w-full">
        Save new password
      </Button>
    </form>
  );
}
