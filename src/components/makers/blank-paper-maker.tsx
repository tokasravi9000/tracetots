"use client";

import { useCallback, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  BLANK_DEFAULTS,
  BLANK_SIZES,
  blankPaperRows,
  blankPaperSheet,
  type BlankPaperOptions,
  type BlankSize,
} from "@/lib/sheets/blank-paper";
import { Button } from "@/components/ui/button";
import { DownloadStatus } from "./name-maker";
import { OptionGroup } from "./option-group";
import { SheetPreview } from "./sheet-preview";
import { useLocalPaper } from "./use-local-paper";
import { usePdfDownload } from "./use-pdf-download";

type Form = Omit<BlankPaperOptions, "margin"> & { margin: "on" | "off"; paper: "A4" | "LETTER" };

const RULING_NAME = { dashed: "dashed middle line", four: "line for tails", plain: "two lines" } as const;

export function BlankPaperMaker({ fontFamily }: { fontFamily: string }) {
  // Every option is a fixed choice, so the server (Zod) does the validation.
  const form = useForm<Form>({ defaultValues: { ...BLANK_DEFAULTS, margin: "on", paper: "A4" } });
  const values = useWatch({ control: form.control });
  const { state, download } = usePdfDownload("/api/make/blank-paper", "tracetots-handwriting-paper.pdf");
  useLocalPaper(useCallback((p) => form.setValue("paper", p), [form]));

  const paper = values.paper ?? "A4";
  const { size = "large", ruling = "dashed", top = "name", colour = "blue" } = values;
  const margin = values.margin !== "off";
  const options = useMemo<BlankPaperOptions>(
    () => ({ size, ruling, top, colour, margin }),
    [size, ruling, top, colour, margin],
  );
  const doc = useMemo(() => blankPaperSheet(paper, options), [paper, options]);
  const rows = blankPaperRows(paper, options);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
      <form
        onSubmit={form.handleSubmit(({ margin, ...data }) => download({ ...data, margin: margin === "on" }))}
        noValidate
        className="flex flex-col gap-6"
      >
        <OptionGroup
          legend="Line size"
          hint="Bigger lines for little hands. Move down a size as writing gets neater."
          inputProps={form.register("size")}
          options={(Object.keys(BLANK_SIZES) as BlankSize[]).map((s) => ({
            value: s,
            label: (
              <span className="flex flex-col leading-tight">
                {BLANK_SIZES[s].label}
                <span className="text-pencil text-[0.8rem] font-normal">{BLANK_SIZES[s].hint}</span>
              </span>
            ),
          }))}
        />

        <OptionGroup
          legend="Lines"
          inputProps={form.register("ruling")}
          options={[
            { value: "dashed", label: "Dashed middle" },
            { value: "four", label: "With tail line" },
            { value: "plain", label: "Two lines" },
          ]}
        />

        <OptionGroup
          legend="Top of the page"
          inputProps={form.register("top")}
          options={[
            { value: "name", label: "Name and date" },
            { value: "picture", label: "Picture box" },
            { value: "none", label: "Lines only" },
          ]}
        />

        <OptionGroup
          legend="Line colour"
          hint="Grey prints clearly on a black-and-white printer."
          inputProps={form.register("colour")}
          options={[
            { value: "blue", label: "Blue" },
            { value: "grey", label: "Grey" },
          ]}
        />

        <OptionGroup
          legend="Red margin line"
          inputProps={form.register("margin")}
          options={[
            { value: "on", label: "On" },
            { value: "off", label: "Off" },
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
          <p className="text-pencil" aria-live="polite">
            {rows} writing lines on the page.
          </p>
          <Button type="submit" pending={state.status === "working"} className="self-start">
            Download handwriting paper
          </Button>
          <DownloadStatus state={state} returnTo="/make/blank-paper" />
        </div>
      </form>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 font-semibold">Preview</p>
        <SheetPreview
          doc={doc}
          fontFamily={fontFamily}
          label={`Preview of blank handwriting paper: ${BLANK_SIZES[options.size].label.toLowerCase()} lines, ${RULING_NAME[options.ruling]}, ${rows} lines`}
        />
      </div>
    </div>
  );
}
