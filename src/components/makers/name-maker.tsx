"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cleanName, maxNameRows, nameTracingSheet } from "@/lib/sheets/templates";
import { nameSheetSchema, type NameSheetInput } from "@/lib/validation/makers";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { OptionGroup } from "./option-group";
import { SheetPreview } from "./sheet-preview";
import { usePdfDownload } from "./use-pdf-download";
import { useLocalPaper } from "./use-local-paper";

/** Reads "#name=Aarav" (set by the home page demo). The hash never reaches our server. */
function nameFromHash() {
  try {
    return new URLSearchParams(window.location.hash.slice(1)).get("name")?.slice(0, 20) ?? "";
  } catch {
    return "";
  }
}

export function NameMaker({ fontFamily }: { fontFamily: string }) {
  const form = useForm<NameSheetInput>({
    resolver: zodResolver(nameSheetSchema),
    defaultValues: { name: "", size: "medium", rows: 6, letterCase: "as-typed", paper: "A4" },
  });
  const values = useWatch({ control: form.control });
  const { state, download } = usePdfDownload("/api/make/name-tracing", "tracetots-name-sheet.pdf");
  useLocalPaper(useCallback((p) => form.setValue("paper", p), [form]));

  useEffect(() => {
    const name = nameFromHash();
    if (name) {
      form.setValue("name", name);
      history.replaceState(null, "", window.location.pathname); // don't keep the name in the address bar
    }
  }, [form]);

  const paper = values.paper ?? "A4";
  const size = values.size ?? "medium";
  const maxRows = maxNameRows(paper, size);
  const rowOptions = Array.from({ length: Math.max(0, maxRows - 1) }, (_, i) => i + 2);

  // Keep the row count valid when the letter size changes.
  useEffect(() => {
    if ((values.rows ?? 0) > maxRows) form.setValue("rows", maxRows);
  }, [maxRows, values.rows, form]);

  const doc = useMemo(
    () =>
      nameTracingSheet(paper, values.name || "Your name", {
        size,
        rows: Math.min(Number(values.rows) || 6, maxRows),
        letterCase: values.letterCase ?? "as-typed",
      }),
    [paper, size, values.name, values.rows, values.letterCase, maxRows],
  );
  const changedChars = values.name && cleanName(values.name) !== values.name.trim();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
      <form onSubmit={form.handleSubmit((data) => download(data))} noValidate className="flex flex-col gap-6">
        <Field
          label="Child’s first name"
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          maxLength={20}
          placeholder="e.g. Aarav"
          hint="We use the name only to draw the sheet. We never save it."
          error={form.formState.errors.name?.message}
          className="text-[1.3rem] font-semibold"
          {...form.register("name")}
        />
        {changedChars ? (
          <p className="text-pencil -mt-3 text-[0.95rem]">
            Accents and symbols are left out on the sheet for now (for example Zoë becomes Zoe).
          </p>
        ) : null}
        <OptionGroup
          legend="Letter size"
          inputProps={form.register("size")}
          options={[
            { value: "large", label: "Big (age 3–4)" },
            { value: "medium", label: "Medium (age 4–5)" },
            { value: "small", label: "Small (age 5–6)" },
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rows" className="font-semibold">
            Lines on the sheet
          </label>
          <select
            id="rows"
            className="border-edge bg-sheet hover:border-ink/30 focus-visible:border-crayon min-h-12 max-w-xs rounded-lg border-2 px-3 text-[1rem]"
            {...form.register("rows", { valueAsNumber: true })}
          >
            {rowOptions.map((n) => (
              <option key={n} value={n}>
                {n} lines
              </option>
            ))}
          </select>
        </div>
        <OptionGroup
          legend="Letters"
          inputProps={form.register("letterCase")}
          options={[
            { value: "as-typed", label: "As typed (Aarav)" },
            { value: "upper", label: "CAPITALS (AARAV)" },
          ]}
        />
        <OptionGroup
          legend="Paper size"
          inputProps={form.register("paper")}
          options={[
            { value: "A4", label: "A4" },
            { value: "LETTER", label: "US Letter" },
          ]}
        />
        <div className="flex flex-col gap-3">
          <Button type="submit" pending={state.status === "working"} className="self-start">
            Download name sheet
          </Button>
          <DownloadStatus state={state} returnTo="/make/name-tracing" />
        </div>
      </form>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 font-semibold" id="preview-label">
          Preview
        </p>
        <SheetPreview doc={doc} fontFamily={fontFamily} label="Preview of the name tracing sheet" />
      </div>
    </div>
  );
}

export function DownloadStatus({
  state,
  returnTo,
}: {
  state: ReturnType<typeof usePdfDownload>["state"];
  returnTo: string;
}) {
  if (state.status === "login") {
    return (
      <Alert tone="info" title="Sign in to download">
        Downloads need a free account.{" "}
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(returnTo)}`}
          className="text-crayon font-semibold underline"
        >
          Sign in
        </Link>{" "}
        or{" "}
        <Link
          href={`/register?callbackUrl=${encodeURIComponent(returnTo)}`}
          className="text-crayon font-semibold underline"
        >
          create an account
        </Link>
        , then come back. You’ll need to type the name again: we don’t keep it.
      </Alert>
    );
  }
  if (state.status === "limit") {
    return (
      <Alert tone="info" title="That’s this month’s free sheets">
        {state.message} New free sheets arrive on the 1st of the month.{" "}
        <Link href="/pricing" className="font-semibold text-crayon underline">
          Get unlimited sheets with Premium
        </Link>
        .
      </Alert>
    );
  }
  if (state.status === "error") return <Alert tone="error">{state.message}</Alert>;
  if (state.status === "done") return <Alert tone="success">{state.message}</Alert>;
  return null;
}
