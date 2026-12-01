"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerAction } from "@/lib/auth/actions";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";
import { Field, Checkbox } from "@/components/ui/field";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "./form-utils";
import { ResendVerification } from "./resend-verification";

export function RegisterForm() {
  const callbackUrl = useSearchParams().get("callbackUrl") ?? undefined;
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", adultConfirmed: false },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((data) =>
    startTransition(async () => {
      setMessage(undefined);
      const result = await registerAction(data, callbackUrl);
      if (result.ok) setSentTo(data.email);
      else setMessage(applyServerErrors(form, result));
    }),
  );

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success" title="Check your email">
          We’ve sent a link to <strong>{sentTo}</strong>. Open it to confirm your address, then you can sign in.
        </Alert>
        <p className="text-pencil">Can’t find it? Look in your spam or promotions folder.</p>
        <ResendVerification email={sentTo} />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <Field label="Your name" autoComplete="name" error={errors.name?.message} {...form.register("name")} />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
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
        Create free account
      </Button>
      <p className="text-pencil text-[0.95rem]">
        By creating an account you agree to our{" "}
        <Link href="/privacy" className="text-crayon font-semibold underline underline-offset-2">
          privacy notice
        </Link>
        . We never ask for your child’s details.
      </p>
    </form>
  );
}
