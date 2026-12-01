"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveWorksheetAction } from "@/lib/admin/actions";
import { slugify, worksheetMetaSchema, type WorksheetMetaInput } from "@/lib/validation/admin";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Option = { slug: string; name: string };
type Props = {
  options: { grades: Option[]; categories: Option[]; subjects: Option[]; skills: Option[] };
  /** Present when editing. */
  initial?: WorksheetMetaInput & { id: string; files: { paperSize: string; sizeBytes: number }[] };
};

const selectClass =
  "min-h-12 rounded-lg border-2 border-edge bg-sheet px-3 hover:border-ink/30 focus-visible:border-crayon";
const FILE_FIELDS = ["pdfA4", "pdfLetter", "preview"] as const;
type FileField = (typeof FILE_FIELDS)[number];

/** Upload / edit a worksheet: details via React Hook Form + Zod, files sent as FormData. */
export function WorksheetForm({ options, initial }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text?: string }>();
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileField, string>>>({});
  const form = useForm<WorksheetMetaInput>({
    resolver: zodResolver(worksheetMetaSchema),
    defaultValues: initial ?? {
      title: "",
      slug: "",
      description: "",
      grades: [],
      category: "",
      subject: "",
      skills: [],
      tags: "",
      difficulty: "EASY",
      status: "DRAFT",
    },
  });
  const { errors } = form.formState;
  const title = useWatch({ control: form.control, name: "title" });
  const slug = useWatch({ control: form.control, name: "slug" });

  const onSubmit = form.handleSubmit((meta, event) => {
    const data = new FormData();
    data.set("meta", JSON.stringify(meta));
    if (initial) data.set("id", initial.id);
    const el = event?.target as HTMLFormElement;
    const missing: Partial<Record<FileField, string>> = {};
    for (const name of FILE_FIELDS) {
      const input = el.elements.namedItem(name) as HTMLInputElement | null;
      const file = input?.files?.[0];
      if (file) data.set(name, file);
    }
    if (!initial && !data.get("pdfA4")) missing.pdfA4 = "Add the A4 PDF.";
    if (!initial && !data.get("preview")) missing.preview = "Add a preview image.";
    setFileErrors(missing);
    if (Object.keys(missing).length) return;

    start(async () => {
      setMessage(undefined);
      const result = await saveWorksheetAction(data);
      if (result.ok) {
        setMessage({ ok: true, text: result.message });
        if (!initial && result.id) router.push(`/admin/worksheets/${result.id}?created=1`);
        else router.refresh();
        return;
      }
      const fe: Partial<Record<FileField, string>> = {};
      for (const [field, msgs] of Object.entries(result.fieldErrors ?? {})) {
        if ((FILE_FIELDS as readonly string[]).includes(field)) fe[field as FileField] = msgs?.[0];
        else if (msgs?.[0]) form.setError(field as keyof WorksheetMetaInput, { message: msgs[0] });
      }
      setFileErrors(fe);
      setMessage({ ok: false, text: result.message ?? "Please check the highlighted fields." });
    });
  });

  const fileInfo = (paper: string) => {
    const f = initial?.files.find((x) => x.paperSize === paper);
    return f ? `Current file: ${(f.sizeBytes / 1024).toFixed(0)} KB. Choose a file only to replace it.` : undefined;
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-2">
      {message?.text ? (
        <div className="lg:col-span-2">
          <Alert tone={message.ok ? "success" : "error"}>{message.text}</Alert>
        </div>
      ) : null}

      <div className="paper flex flex-col gap-5 p-5 sm:p-6">
        <h2 className="text-[1.3rem]">Details</h2>
        <Field label="Title" error={errors.title?.message} {...form.register("title")} />
        <Field
          label="Web address (slug)"
          hint={`/worksheet/${slug || slugify(title || "") || "…"}. Leave empty to make one from the title.`}
          error={errors.slug?.message}
          {...form.register("slug")}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="font-semibold">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            aria-invalid={errors.description ? true : undefined}
            className={`bg-sheet focus-visible:border-crayon rounded-lg border-2 px-3.5 py-3 outline-none focus-visible:outline-offset-0 ${errors.description ? "border-danger" : "border-edge"}`}
            {...form.register("description")}
          />
          {errors.description ? (
            <p className="text-danger text-[0.95rem] font-semibold">{errors.description.message}</p>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="category"
            label="Activity"
            error={errors.category?.message}
            options={options.categories}
            register={form.register("category")}
          />
          <SelectField
            id="subject"
            label="Subject"
            error={errors.subject?.message}
            options={options.subjects}
            register={form.register("subject")}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="difficulty" className="font-semibold">
              Level
            </label>
            <select id="difficulty" className={selectClass} {...form.register("difficulty")}>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">A little harder</option>
              <option value="HARD">Challenge</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="status" className="font-semibold">
              Status
            </label>
            <select id="status" className={selectClass} {...form.register("status")}>
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published</option>
              <option value="PENDING_REVIEW">Needs review</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
        <CheckboxGroup
          legend="Age groups"
          error={errors.grades?.message}
          options={options.grades}
          register={form.register("grades")}
        />
        <CheckboxGroup legend="Skills" options={options.skills} register={form.register("skills")} columns />
        <Field
          label="Tags"
          hint="Separate with commas, e.g. animals, farm, spring"
          error={errors.tags?.message}
          {...form.register("tags")}
        />
      </div>

      <div className="paper flex flex-col gap-5 p-5 sm:p-6 lg:self-start">
        <h2 className="text-[1.3rem]">Files</h2>
        <FileField
          name="pdfA4"
          label="PDF, A4 size"
          accept="application/pdf"
          required={!initial}
          hint={fileInfo("A4") ?? "Required. Up to 15 MB."}
          error={fileErrors.pdfA4}
        />
        <FileField
          name="pdfLetter"
          label="PDF, US Letter size"
          accept="application/pdf"
          hint={fileInfo("LETTER") ?? "Optional. If missing, US visitors get the A4 file."}
          error={fileErrors.pdfLetter}
        />
        <FileField
          name="preview"
          label="Preview image"
          accept="image/png,image/jpeg,image/webp"
          required={!initial}
          hint={
            initial
              ? "Choose an image only to replace the preview."
              : "PNG, JPG or WebP, at least 800 px wide. We add the watermark."
          }
          error={fileErrors.preview}
        />
        <Button type="submit" pending={pending} className="self-start">
          {initial ? "Save changes" : "Upload worksheet"}
        </Button>
      </div>
    </form>
  );
}

function SelectField({
  id,
  label,
  error,
  options,
  register,
}: {
  id: string;
  label: string;
  error?: string;
  options: Option[];
  register: ReturnType<ReturnType<typeof useForm<WorksheetMetaInput>>["register"]>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        className={`${selectClass} ${error ? "border-danger" : ""}`}
        {...register}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.slug} value={o.slug}>
            {o.name}
          </option>
        ))}
      </select>
      {error ? <p className="text-danger text-[0.95rem] font-semibold">{error}</p> : null}
    </div>
  );
}

function CheckboxGroup({
  legend,
  options,
  register,
  error,
  columns,
}: {
  legend: string;
  options: Option[];
  register: ReturnType<ReturnType<typeof useForm<WorksheetMetaInput>>["register"]>;
  error?: string;
  columns?: boolean;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className={columns ? "grid gap-2 sm:grid-cols-2" : "flex flex-wrap gap-x-5 gap-y-2"}>
        {options.map((o) => (
          <label key={o.slug} className="flex min-h-9 items-center gap-2.5">
            <input type="checkbox" value={o.slug} className="accent-crayon size-5" {...register} />
            {o.name}
          </label>
        ))}
      </div>
      {error ? <p className="text-danger mt-1 text-[0.95rem] font-semibold">{error}</p> : null}
    </fieldset>
  );
}

function FileField({
  name,
  label,
  accept,
  hint,
  error,
  required,
}: {
  name: string;
  label: string;
  accept: string;
  hint?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="font-semibold">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {hint ? <p className="text-pencil text-[0.95rem]">{hint}</p> : null}
      <input
        id={name}
        name={name}
        type="file"
        accept={accept}
        aria-invalid={error ? true : undefined}
        className="border-edge bg-paper file:bg-crayon rounded-lg border-2 border-dashed p-3 file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2 file:font-semibold file:text-white"
      />
      {error ? <p className="text-danger text-[0.95rem] font-semibold">{error}</p> : null}
    </div>
  );
}
