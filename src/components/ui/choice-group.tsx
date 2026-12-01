import type { ComponentProps, ReactNode } from "react";

type Option = { value: string; label: string; description: ReactNode };

/** Big tappable radio options (e.g. "I'm a parent" / "I'm a teacher"). */
export function ChoiceGroup({
  legend,
  options,
  error,
  inputProps,
}: {
  legend: string;
  options: Option[];
  error?: string;
  inputProps: Omit<ComponentProps<"input">, "type" | "value">;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-invalid={error ? true : undefined}>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="border-edge bg-sheet hover:border-ink/30 has-[:checked]:border-crayon has-[:checked]:bg-tint-tracing has-[:focus-visible]:outline-crayon flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3.5 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              value={o.value}
              className="accent-crayon mt-1 size-5 shrink-0 focus-visible:outline-none"
              {...inputProps}
            />
            <span>
              <span className="block font-semibold">{o.label}</span>
              <span className="text-pencil block text-[0.95rem]">{o.description}</span>
            </span>
          </label>
        ))}
      </div>
      {error ? <p className="text-danger text-[0.95rem] font-semibold">{error}</p> : null}
    </fieldset>
  );
}
