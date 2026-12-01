"use client";

import { useCallback, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { countingMakerSheet } from "@/lib/sheets/templates";
import { COUNTING_PICTURES, SHAPES, type ShapeName } from "@/lib/sheets/shapes";
import { Button } from "@/components/ui/button";
import { DownloadStatus } from "./name-maker";
import { OptionGroup } from "./option-group";
import { SheetPreview } from "./sheet-preview";
import { useLocalPaper } from "./use-local-paper";
import { usePdfDownload } from "./use-pdf-download";

export function CountingMaker({ fontFamily }: { fontFamily: string }) {
  // Every option is a fixed choice, so the server (Zod) does the validation.
  const form = useForm<{ max: "5" | "10" | "20"; picture: string; seed: number; paper: "A4" | "LETTER" }>({
    defaultValues: { max: "10", picture: "apple", seed: 1, paper: "A4" },
  });
  const values = useWatch({ control: form.control });
  const { state, download } = usePdfDownload("/api/make/counting", "tracetots-counting-sheet.pdf");
  useLocalPaper(useCallback((p) => form.setValue("paper", p), [form]));

  const max = (Number(values.max) || 10) as 5 | 10 | 20;
  const picture = (values.picture ?? "apple") as ShapeName;
  const doc = useMemo(
    () => countingMakerSheet(values.paper ?? "A4", picture, max, values.seed ?? 1),
    [values.paper, picture, max, values.seed],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
      <form
        onSubmit={form.handleSubmit((data) => download({ ...data, max: Number(data.max) }))}
        noValidate
        className="flex flex-col gap-6"
      >
        <OptionGroup
          legend="Numbers"
          inputProps={form.register("max")}
          options={[
            { value: "5", label: "1 to 5" },
            { value: "10", label: "1 to 10" },
            { value: "20", label: "1 to 20" },
          ]}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Pictures to count</legend>
          <div className="grid grid-cols-5 gap-2 sm:max-w-md">
            {COUNTING_PICTURES.map((name) => (
              <label
                key={name}
                title={SHAPES[name].plural}
                className="border-edge bg-sheet hover:border-ink/30 has-[:checked]:border-crayon has-[:checked]:bg-tint-counting has-[:focus-visible]:outline-crayon flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 p-2 text-[0.85rem] font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2"
              >
                <input type="radio" value={name} className="sr-only" {...form.register("picture")} />
                <PictureIcon name={name} />
                <span className="capitalize">{SHAPES[name].plural}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold">Numbers on the sheet</span>
          <p className="text-pencil text-[0.95rem]">Want different numbers? Shuffle for a new sheet.</p>
          <Button
            type="button"
            variant="secondary"
            className="self-start"
            onClick={() => form.setValue("seed", Math.floor(Math.random() * 1_000_000))}
          >
            Shuffle numbers
          </Button>
        </div>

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
            Download counting sheet
          </Button>
          <DownloadStatus state={state} returnTo="/make/counting" />
        </div>
      </form>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 font-semibold">Preview</p>
        <SheetPreview
          doc={doc}
          fontFamily={fontFamily}
          label={`Preview of a counting sheet with ${SHAPES[picture].plural}, numbers 1 to ${max}`}
        />
      </div>
    </div>
  );
}

function PictureIcon({ name }: { name: ShapeName }) {
  const shape = SHAPES[name] as { d: string; fill?: string };
  return (
    <svg viewBox="0 0 100 100" className="size-10" aria-hidden="true">
      <path
        d={shape.d}
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {shape.fill ? <path d={shape.fill} fill="currentColor" /> : null}
    </svg>
  );
}
