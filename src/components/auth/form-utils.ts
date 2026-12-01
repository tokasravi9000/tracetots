import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import type { ActionResult } from "@/lib/validation/auth";

/** Copies server-side field errors into React Hook Form. Returns the general message, if any. */
export function applyServerErrors<T extends FieldValues>(form: UseFormReturn<T>, result: ActionResult) {
  for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
    if (messages?.[0]) form.setError(field as Path<T>, { message: messages[0] });
  }
  return result.message ?? (result.fieldErrors ? undefined : "Something went wrong. Please try again.");
}
