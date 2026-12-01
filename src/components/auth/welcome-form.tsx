"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { completeWelcomeAction } from "@/lib/auth/actions";
import { welcomeSchema, type WelcomeInput } from "@/lib/validation/auth";
import { Checkbox } from "@/components/ui/field";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "./form-utils";

export function WelcomeForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const form = useForm<WelcomeInput>({
    resolver: zodResolver(welcomeSchema),
    defaultValues: { adultConfirmed: false },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((data) =>
    startTransition(async () => {
      const result = await completeWelcomeAction(data);
      if (result && !result.ok) setMessage(applyServerErrors(form, result));
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <ChoiceGroup
        legend="Who are you?"
        error={errors.role?.message}
        inputProps={form.register("role")}
        options={[
          { value: "PARENT", label: "I’m a parent", description: "Sheets for my child at home" },
          { value: "TEACHER", label: "I’m a teacher", description: "Sheets for my class or play school" },
        ]}
      />
      <Checkbox
        label="I’m 18 or older. This account is for me, not for a child."
        error={errors.adultConfirmed?.message}
        {...form.register("adultConfirmed")}
      />
      <Button type="submit" pending={pending} className="w-full">
        Continue
      </Button>
    </form>
  );
}
