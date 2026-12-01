"use client";

import { useState, useTransition } from "react";
import { useForm, type FieldValues, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordAction, requestEmailChangeAction, updateProfileAction } from "@/lib/account/actions";
import {
  changeEmailSchema,
  changePasswordSchema,
  profileSchema,
  type ChangeEmailInput,
  type ChangePasswordInput,
  type ProfileInput,
} from "@/lib/validation/account";
import type { ActionResult } from "@/lib/validation/auth";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "@/components/auth/form-utils";

/** Runs a server action for a form and keeps a success/error message. */
function useActionForm<T extends FieldValues>(
  form: UseFormReturn<T>,
  action: (data: T) => Promise<ActionResult>,
  onOk?: () => void,
) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message?: string }>();
  const onSubmit = form.handleSubmit((data) =>
    start(async () => {
      const r = await action(data);
      if (r.ok) {
        setResult({ ok: true, message: r.message });
        onOk?.();
      } else setResult({ ok: false, message: applyServerErrors(form, r) });
    }),
  );
  const status = result?.message ? <Alert tone={result.ok ? "success" : "error"}>{result.message}</Alert> : null;
  return { pending, onSubmit, status };
}

const selectClass =
  "min-h-12 rounded-lg border-2 border-edge bg-sheet px-3 hover:border-ink/30 focus-visible:border-crayon";

export function ProfileForm({
  defaults,
}: {
  defaults: ProfileInput;
}) {
  const form = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: defaults });
  const { pending, onSubmit, status } = useActionForm(form, updateProfileAction);
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {status}
      <Field
        label="Your name"
        autoComplete="name"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />
      <p className="text-[0.95rem] text-pencil">
        Children’s age groups are now on the <a href="/account/children" className="font-semibold text-crayon underline">Children</a> page.
      </p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="paperSize" className="font-semibold">
          Default paper size
        </label>
        <select id="paperSize" className={selectClass} {...form.register("paperSize")}>
          <option value="A4">A4</option>
          <option value="LETTER">US Letter</option>
        </select>
      </div>
      <Button type="submit" pending={pending} className="self-start">
        Save changes
      </Button>
    </form>
  );
}

export function EmailForm({ currentEmail, hasPassword }: { currentEmail: string; hasPassword: boolean }) {
  const form = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: "", currentPassword: "" },
  });
  const { pending, onSubmit, status } = useActionForm(form, requestEmailChangeAction, () => form.reset());
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <p className="text-pencil">
        You sign in with <strong className="text-ink">{currentEmail}</strong>.
      </p>
      {status}
      <Field
        label="New email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      {hasPassword ? (
        <Field
          label="Your current password"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.currentPassword?.message}
          {...form.register("currentPassword")}
        />
      ) : null}
      <Button type="submit" variant="secondary" pending={pending} className="self-start">
        Change email
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const { pending, onSubmit, status } = useActionForm(form, changePasswordAction, () => form.reset());
  const { errors } = form.formState;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {status}
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register("currentPassword")}
      />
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
      <Button type="submit" variant="secondary" pending={pending} className="self-start">
        Change password
      </Button>
    </form>
  );
}
