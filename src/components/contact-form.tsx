"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactAction } from "@/lib/contact/actions";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { applyServerErrors } from "@/components/auth/form-utils";

export function ContactForm() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [sent, setSent] = useState(false);
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", topic: "question", message: "", website: "" },
  });
  const { errors } = form.formState;

  if (sent) {
    return (
      <Alert tone="success" title="Thank you! Your message is on its way.">
        We read every message and usually reply within two working days.
      </Alert>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={form.handleSubmit((data) =>
        start(async () => {
          const result = await contactAction(data);
          if (result.ok) setSent(true);
          else setMessage(applyServerErrors(form, result));
        }),
      )}
    >
      {message ? <Alert tone="error">{message}</Alert> : null}
      <Field label="Your name" autoComplete="name" error={errors.name?.message} {...form.register("name")} />
      <Field
        label="Your email"
        type="email"
        autoComplete="email"
        hint="So we can reply."
        error={errors.email?.message}
        {...form.register("email")}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="topic" className="font-semibold">
          What is it about?
        </label>
        <select
          id="topic"
          className="border-edge bg-sheet hover:border-ink/30 focus-visible:border-crayon min-h-12 rounded-lg border-2 px-3"
          {...form.register("topic")}
        >
          <option value="question">A question</option>
          <option value="idea">An idea for a sheet</option>
          <option value="problem">Something isn’t working</option>
          <option value="school">My school or play school</option>
          <option value="other">Something else</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="font-semibold">
          Message
        </label>
        <textarea
          id="message"
          rows={6}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "message-error" : undefined}
          className={`bg-sheet focus-visible:border-crayon rounded-lg border-2 px-3.5 py-3 text-[1.05rem] outline-none focus-visible:outline-offset-0 ${errors.message ? "border-danger" : "border-edge hover:border-ink/30"}`}
          {...form.register("message")}
        />
        {errors.message ? (
          <p id="message-error" className="text-danger text-[0.95rem] font-semibold">
            {errors.message.message}
          </p>
        ) : null}
      </div>
      {/* Honeypot: hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website <input tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>
      <Button type="submit" pending={pending} className="self-start">
        Send message
      </Button>
      <p className="text-pencil text-[0.95rem]">Please don’t include your child’s personal details in your message.</p>
    </form>
  );
}
