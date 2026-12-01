import type { ComponentProps, ReactNode } from "react";

/** Segmented radio buttons (sizes, ranges, paper). */
export function OptionGroup({
  legend,
  options,
  inputProps,
  hint,
}: {
  legend: string;
  options: { value: string; label: ReactNode }[];
  inputProps: Omit<ComponentProps<"input">, "type" | "value">;
  hint?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{legend}</legend>
      {hint ? <p className="text-pencil -mt-1 text-[0.95rem]">{hint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="border-edge bg-sheet text-ink hover:border-ink/30 has-[:checked]:border-crayon has-[:checked]:bg-tint-tracing has-[:checked]:text-crayon has-[:focus-visible]:outline-crayon min-h-11 cursor-pointer rounded-lg border-2 px-4 py-2 font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2"
          >
            <input type="radio" value={o.value} className="sr-only" {...inputProps} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
