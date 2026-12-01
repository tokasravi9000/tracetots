import { useId, type ComponentProps, type ReactNode } from "react";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

/** Labelled text input with hint and error, wired up for screen readers. */
export function Field({ label, error, hint, id, className = "", ...props }: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-pencil text-[0.95rem]">
          {hint}
        </p>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={`bg-sheet text-ink placeholder:text-pencil/70 focus-visible:border-crayon min-h-12 rounded-lg border-2 px-3.5 text-[1.05rem] transition-colors outline-none focus-visible:outline-offset-0 ${error ? "border-danger" : "border-edge hover:border-ink/30"} ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-danger text-[0.95rem] font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type CheckboxProps = ComponentProps<"input"> & { label: ReactNode; error?: string };

export function Checkbox({ label, error, id, ...props }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className="accent-crayon mt-0.5 size-6 shrink-0"
          {...props}
        />
        <label htmlFor={inputId} className="leading-snug">
          {label}
        </label>
      </div>
      {error ? (
        <p id={errorId} className="text-danger pl-9 text-[0.95rem] font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}
