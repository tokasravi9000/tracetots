"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  GRADES,
  LEVELS,
  LEVEL_INFO,
  OPERATIONS,
  OPERATION_INFO,
  MAX_REPEATS,
  generateQuestions,
  maxQuestions,
  operationsForGrade,
  questionKey,
  repeatedCount,
  type Grade,
  type Level,
  type Operation,
} from "@/lib/maths/generate";
import { DEFAULT_MATHS_FORM, formFromParams, mixedParts, toSheetOptions, type MathsForm } from "@/lib/maths/options";
import { mathsLanguages } from "@/lib/maths/text";
import { buildMathsSheet } from "@/lib/sheets/maths-sheet";
import { DownloadStatus } from "./name-maker";
import { OptionGroup } from "./option-group";
import { SheetPreview } from "./sheet-preview";
import { useLocalPaper } from "./use-local-paper";
import { usePdfDownload } from "./use-pdf-download";

/** Form fields as the inputs hold them (radios and checkboxes are strings). */
type Fields = {
  op: string;
  level: string;
  grade: string;
  mixedOps: string[];
  tables: string[];
  count: string;
  layout: string;
  wordProblems: boolean;
  nameLine: boolean;
  language: string;
  seed: number;
  paper: "A4" | "LETTER";
};

const toFields = (f: MathsForm): Fields => ({
  ...f,
  level: String(f.level),
  count: String(f.count),
  tables: f.tables.map(String),
});

function toForm(v: Partial<Fields>): MathsForm {
  const d = DEFAULT_MATHS_FORM;
  return {
    op: (v.op as MathsForm["op"]) ?? d.op,
    level: (Number(v.level) || d.level) as Level,
    grade: (v.grade as Grade) ?? d.grade,
    mixedOps: (v.mixedOps as Operation[] | undefined) ?? d.mixedOps,
    tables: v.tables?.length ? v.tables.map(Number) : d.tables,
    count: (Number(v.count) || d.count) as MathsForm["count"],
    layout: v.layout === "vertical" ? "vertical" : "horizontal",
    wordProblems: Boolean(v.wordProblems),
    nameLine: v.nameLine ?? d.nameLine,
    language: v.language === "hi" ? "hi" : "en",
    seed: v.seed ?? d.seed,
    avoid: [],
    paper: v.paper ?? d.paper,
  };
}

const pill =
  "border-edge bg-sheet text-ink hover:border-ink/30 has-[:checked]:border-crayon has-[:checked]:bg-tint-tracing has-[:checked]:text-crayon has-[:focus-visible]:outline-crayon has-[:disabled]:opacity-50 min-h-11 cursor-pointer rounded-lg border-2 px-4 py-2 font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2";
const gradeNames = (grades: readonly Grade[]) => grades.map((g) => GRADES.find((x) => x.slug === g)!.name).join(", ");

/** A random seed different from the current one. */
function newSeed(old: number) {
  let next = old;
  while (next === old) next = 1 + Math.floor(Math.random() * 1_000_000);
  return next;
}

export function MathsMaker({ fontFamily }: { fontFamily: string }) {
  const params = useSearchParams();
  const form = useForm<Fields>({
    defaultValues: toFields({ ...DEFAULT_MATHS_FORM, ...formFromParams((k) => params.get(k)) }),
  });
  const values = useWatch({ control: form.control });
  // The seed has no input of its own, so it lives in React state: "Generate new sheet" redraws at once.
  // `avoid` holds the previous sheet's questions, so the new sheet repeats as few as possible.
  const [{ seed, avoid }, setFresh] = useState(() => ({
    seed: formFromParams((k) => params.get(k)).seed ?? DEFAULT_MATHS_FORM.seed,
    avoid: [] as string[],
  }));
  // "New sheet ready" message under the button, shown for a few seconds after each click.
  const [notice, setNotice] = useState(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const { state, download } = usePdfDownload("/api/make/maths", "tracetots-maths-sheet.pdf");
  const image = usePdfDownload(
    "/api/make/maths?as=png",
    "tracetots-maths-sheet.png",
    "Your images are downloading: the sheet and the answer key, one PNG per page.",
  );
  useLocalPaper(useCallback((p) => form.setValue("paper", p), [form]));

  const f = { ...toForm(values), seed, avoid };
  const options = toSheetOptions(f);
  const levels = options.parts.map((p) => p.level);
  const allPictures = levels.every((l) => l === 1);
  const layouts = new Set(options.parts.flatMap((p) => LEVEL_INFO[p.op][p.level].layouts));
  const canChooseLayout = layouts.has("horizontal") && layouts.has("vertical");
  const most = maxQuestions(options.parts, f.tables);
  const questions = generateQuestions(options);
  const repeats = repeatedCount(questions, avoid);
  const languages = mathsLanguages();

  // English: drawn here from the same code as the PDF. Hindi: shaped on the server.
  // Building a sheet takes about a millisecond, so it is simply redrawn on each change.
  const local = f.language === "en" ? buildMathsSheet(options) : null;
  const formKey = JSON.stringify(f); // the form hands back new objects on every change
  const [hindi, setHindi] = useState<{ pages: string[]; answers: string } | null>(null);
  useEffect(() => {
    if ((JSON.parse(formKey) as MathsForm).language !== "hi") return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/make/maths/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: formKey,
        signal: ctrl.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(setHindi)
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [formKey]);

  const title =
    f.op === "mixed"
      ? `mixed maths for ${GRADES.find((g) => g.slug === f.grade)!.name}`
      : `${OPERATION_INFO[f.op].name.toLowerCase()}, level ${f.level}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
      <form
        onSubmit={form.handleSubmit(() => download({ ...toForm(form.getValues()), seed, avoid }))}
        noValidate
        className="flex flex-col gap-6"
      >
        <OptionGroup
          legend="Operation"
          inputProps={form.register("op")}
          options={[
            ...OPERATIONS.map((op) => ({ value: op, label: OPERATION_INFO[op].name })),
            { value: "mixed", label: "Mixed" },
          ]}
        />

        {f.op === "mixed" ? (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">Class</legend>
              <select
                {...form.register("grade")}
                className="border-edge bg-sheet min-h-12 rounded-lg border-2 px-3 sm:max-w-xs"
              >
                {GRADES.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">Mix these</legend>
              <div className="flex flex-wrap gap-2">
                {OPERATIONS.map((op) => {
                  const available = operationsForGrade(f.grade).includes(op);
                  return (
                    <label key={op} className={pill}>
                      <input
                        type="checkbox"
                        value={op}
                        disabled={!available}
                        className="sr-only"
                        {...form.register("mixedOps")}
                      />
                      {OPERATION_INFO[op].name}
                    </label>
                  );
                })}
              </div>
              <p className="text-pencil text-[0.95rem]">
                Each one at the level for {GRADES.find((g) => g.slug === f.grade)!.name}:{" "}
                {mixedParts(f.grade, f.mixedOps)
                  .map((p) => `${OPERATION_INFO[p.op].name.toLowerCase()} level ${p.level}`)
                  .join(", ")}
                .
              </p>
            </fieldset>
          </>
        ) : (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">Level</legend>
            <div className="flex flex-col gap-2">
              {LEVELS.map((l) => {
                const info = LEVEL_INFO[f.op as Operation][l];
                return (
                  <label key={l} className={`${pill} flex items-baseline gap-2`}>
                    <input type="radio" value={String(l)} className="sr-only" {...form.register("level")} />
                    <span>Level {l}</span>
                    <span className="text-pencil font-normal">
                      {info.label} · {gradeNames(info.grades)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {f.op === "multiply" && f.level === 3 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">Tables</legend>
            <div className="flex flex-wrap gap-2">
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
                <label key={t} className={pill}>
                  <input type="checkbox" value={String(t)} className="sr-only" {...form.register("tables")} />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <OptionGroup
          legend="Number of questions"
          hint={most < 30 ? `This sheet can have up to ${most} different questions.` : undefined}
          inputProps={form.register("count")}
          options={(["10", "20", "30"] as const).map((c) => ({
            value: c,
            label: Number(c) > most && Number(c) - 10 >= most ? <s>{c}</s> : c,
          }))}
        />

        {canChooseLayout ? (
          <OptionGroup
            legend="Layout"
            inputProps={form.register("layout")}
            options={[
              { value: "horizontal", label: "Across (7 + 5 = __)" },
              { value: "vertical", label: "Stacked in columns" },
            ]}
          />
        ) : (
          <p className="text-pencil">
            <span className="text-ink font-semibold">Layout: </span>
            {layouts.has("picture")
              ? "pictures"
              : layouts.has("long-division")
                ? "long division"
                : "across (7 + 5 = __)"}
          </p>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Extras</legend>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              disabled={allPictures}
              className="accent-crayon size-5"
              {...form.register("wordProblems")}
            />
            <span>
              Word problems
              {allPictures ? (
                <span className="text-pencil"> (not on picture sheets)</span>
              ) : (
                <span className="text-pencil"> (rupees, mangoes, laddoos…)</span>
              )}
            </span>
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="accent-crayon size-5" {...form.register("nameLine")} />
            <span>Name and date line at the top</span>
          </label>
        </fieldset>

        {languages.length > 1 ? (
          <OptionGroup
            legend="Instructions"
            inputProps={form.register("language")}
            options={[
              { value: "en", label: "English" },
              { value: "hi", label: <span lang="hi">हिंदी</span> },
            ]}
          />
        ) : null}

        <OptionGroup
          legend="Paper size"
          inputProps={form.register("paper")}
          options={[
            { value: "A4", label: "A4" },
            { value: "LETTER", label: "US Letter" },
          ]}
        />

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold">Questions on the sheet</span>
          <p className="text-pencil text-[0.95rem]">
            The same sheet and answer key every time, until you ask for a new one.
          </p>
          <Button
            type="button"
            variant="secondary"
            className="self-start"
            onClick={() => {
              setFresh({ seed: newSeed(seed), avoid: questions.map(questionKey) });
              setNotice(true);
              clearTimeout(noticeTimer.current);
              noticeTimer.current = setTimeout(() => setNotice(false), 5000);
            }}
          >
            Generate new sheet
          </Button>
          {/* Always in the page so screen readers announce the message when it appears. */}
          <p role="status" aria-live="polite" className="text-[0.95rem]">
            {notice ? (
              <span className="text-success font-semibold">
                ✓ New sheet ready
                {repeats <= MAX_REPEATS
                  ? `: ${questions.length - repeats} of ${questions.length} questions are new.`
                  : "."}
              </span>
            ) : null}
            {repeats > MAX_REPEATS ? (
              <span className="text-pencil block">
                {repeats} of these questions were also on the last sheet: this level only has{" "}
                {Number.isFinite(most) ? most : "a few"} different questions. Choose fewer questions per sheet for more
                variety.
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Button type="submit" pending={state.status === "working"}>
              Download sheet + answer key
            </Button>
            <Button
              type="button"
              variant="secondary"
              pending={image.state.status === "working"}
              onClick={() => image.download({ ...toForm(form.getValues()), seed, avoid })}
            >
              Download as image (PNG)
            </Button>
          </div>
          <DownloadStatus state={state} returnTo="/make/maths" />
          <DownloadStatus state={image.state} returnTo="/make/maths" />
        </div>
      </form>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
        {local ? (
          <>
            {local.pages.map((doc, i) => (
              <div key={i}>
                <p className="mb-2 font-semibold">{i === 0 ? "Preview" : `Page ${i + 1}`}</p>
                <SheetPreview doc={doc} fontFamily={fontFamily} label={`Preview of a ${title} sheet, page ${i + 1}`} />
              </div>
            ))}
            <details>
              <summary className="text-crayon cursor-pointer font-semibold underline underline-offset-2">
                Show the answer key
              </summary>
              <div className="mt-3">
                <SheetPreview doc={local.answers} fontFamily={fontFamily} label={`Answer key for the ${title} sheet`} />
              </div>
            </details>
          </>
        ) : hindi ? (
          <>
            {hindi.pages.map((svg, i) => (
              <div key={i}>
                <p className="mb-2 font-semibold">{i === 0 ? "Preview" : `Page ${i + 1}`}</p>
                <div
                  role="img"
                  aria-label={`Preview of a ${title} sheet, page ${i + 1}`}
                  className="paper overflow-hidden [&>svg]:h-auto [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              </div>
            ))}
            <details>
              <summary className="text-crayon cursor-pointer font-semibold underline underline-offset-2">
                Show the answer key
              </summary>
              <div
                role="img"
                aria-label={`Answer key for the ${title} sheet`}
                className="paper mt-3 overflow-hidden [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: hindi.answers }}
              />
            </details>
          </>
        ) : (
          <div className="paper aspect-[210/297]" aria-busy="true" />
        )}
      </div>
    </div>
  );
}
