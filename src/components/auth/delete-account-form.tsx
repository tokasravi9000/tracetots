"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deleteAccountAction } from "@/lib/auth/actions";
import { deleteAccountSchema, type DeleteAccountInput } from "@/lib/validation/auth";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "./form-utils";

export function DeleteAccountForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { confirm: "" },
  });

  const onSubmit = form.handleSubmit((data) =>
    startTransition(async () => {
      const result = await deleteAccountAction(data);
      if (result && !result.ok) setMessage(applyServerErrors(form, result));
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <Field
        label="Type DELETE to confirm"
        autoComplete="off"
        autoCapitalize="characters"
        error={form.formState.errors.confirm?.message}
        {...form.register("confirm")}
      />
      <Button type="submit" variant="danger" pending={pending} className="self-start">
        Delete my account
      </Button>
    </form>
  );
}
