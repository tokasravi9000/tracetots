"use client";

import { useEffect, useState, useTransition } from "react";
import {
  estimateGenerationAction,
  seedLibraryAction,
  startGenerationAction,
  type Estimate,
  type GenerationInput,
} from "@/lib/admin/generation-actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { JobProgress } from "./job-progress";
import type { JobSummary } from "@/lib/generation/runner";

type SectionOption = {
  section: string;
  name: string;
  nativeName: string | null;
  language: string;
  category: string;
  target: number;
};
const THEMES = ["animals", "fruits", "vegetables", "vehicles", "nature", "home", "school", "festivals", "christmas"];
const AGES: [GenerationInput["ageGroup"], string][] = [
  ["all", "All ages"],
  ["3-4", "Nursery (3–4)"],
  ["4-5", "LKG (4–5)"],
  ["5-6", "UKG (5–6)"],
];
const COUNTS = ["10", "25", "50", "100", "target", "custom"] as const;

const smallBtn =
  "min-h-10 rounded-lg border-2 border-edge bg-sheet px-3 font-semibold hover:border-crayon hover:text-crayon disabled:opacity-50 disabled:hover:border-edge disabled:hover:text-current";

/** "Select all" / "Unselect all" buttons for a list of checkboxes. */
function AllButtons({
  what,
  chosen,
  total,
  onAll,
  onNone,
}: {
  what: string;
  chosen: number;
  total: number;
  onAll: () => void;
  onNone: () => void;
}) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className={smallBtn}
        disabled={chosen === total}
        onClick={onAll}
        aria-label={`Select all ${what}`}
      >
        Select all
      </button>
      <button
        type="button"
        className={smallBtn}
        disabled={chosen === 0}
        onClick={onNone}
        aria-label={`Unselect all ${what}`}
      >
        Unselect all
      </button>
      <span className="text-pencil text-[0.95rem]" aria-live="polite">
        {chosen} of {total} selected
      </span>
    </span>
  );
}

const chip =
  "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border-2 border-edge bg-sheet px-3 py-1.5 has-[:checked]:border-crayon has-[:checked]:bg-tint-tracing has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-crayon";

export function GenerateForm({ sections }: { sections: SectionOption[] }) {
  const [chosen, setChosen] = useState<string[]>(sections.map((s) => s.section));
  const [ageGroup, setAgeGroup] = useState<GenerationInput["ageGroup"]>("all");
  const [countMode, setCountMode] = useState<(typeof COUNTS)[number]>("25");
  const [custom, setCustom] = useState(40);
  const [allThemes, setAllThemes] = useState(true);
  const [themes, setThemes] = useState<string[]>([]);
  const [publish, setPublish] = useState(false);
  const [estimate, setEstimate] = useState<Estimate>();
  const [message, setMessage] = useState<string>();
  const [job, setJob] = useState<JobSummary>();
  const [pending, start] = useTransition();

  const input: GenerationInput = {
    sections: chosen,
    ageGroup,
    count:
      countMode === "target"
        ? "target"
        : countMode === "custom"
          ? Math.max(1, Math.min(500, custom))
          : Number(countMode),
    themes: allThemes ? [] : themes,
    publish,
  };
  const key = JSON.stringify(input);

  // Live estimate (debounced) whenever the options change.
  useEffect(() => {
    const t = setTimeout(async () => {
      if (!chosen.length) return setEstimate(undefined);
      const r = await estimateGenerationAction(JSON.parse(key));
      if (r.ok) setEstimate(r);
    }, 300);
    return () => clearTimeout(t);
  }, [key, chosen.length]);

  const begin = (action: () => ReturnType<typeof startGenerationAction>) =>
    start(async () => {
      setMessage(undefined);
      const r = await action();
      if (!r.ok) return setMessage(r.message);
      const res = await fetch(`/api/admin/generation/${r.jobId}`);
      setJob(await res.json());
    });

  if (job) return <JobProgress initial={job} />;

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const skills = sections.filter((s) => s.category === "skills").map((s) => s.section);
  const of = (lang: string) => sections.filter((s) => s.language === lang).map((s) => s.section);
  const hasAll = (list: string[]) => list.length > 0 && list.every((s) => chosen.includes(s));
  const toggleGroup = (list: string[]) =>
    setChosen(hasAll(list) ? chosen.filter((s) => !list.includes(s)) : [...new Set([...chosen, ...list])]);

  return (
    <div className="flex flex-col gap-6">
      {message ? <Alert tone="error">{message}</Alert> : null}

      <fieldset className="paper p-5">
        <legend className="sr-only">Sections</legend>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[1.25rem]">Sections</h2>
          <AllButtons
            what="sections"
            chosen={chosen.length}
            total={sections.length}
            onAll={() => setChosen(sections.map((s) => s.section))}
            onNone={() => setChosen([])}
          />
          {of("hi").length ? (
            <span className="flex flex-wrap gap-2">
              <label className={chip}>
                <input
                  type="checkbox"
                  checked={hasAll(of("en"))}
                  onChange={() => toggleGroup(of("en"))}
                  className="accent-crayon size-5"
                />
                <span className="font-semibold">All English sections</span>
              </label>
              <label className={chip}>
                <input
                  type="checkbox"
                  checked={hasAll(skills)}
                  onChange={() => toggleGroup(skills)}
                  className="accent-crayon size-5"
                />
                <span className="font-semibold">All skill sections (fine motor)</span>
              </label>
              <label className={chip}>
                <input
                  type="checkbox"
                  checked={hasAll(of("hi"))}
                  onChange={() => toggleGroup(of("hi"))}
                  className="accent-crayon size-5"
                />
                <span className="font-semibold">
                  All Hindi sections <span lang="hi">(हिंदी)</span>
                </span>
              </label>
            </span>
          ) : null}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((s, i) => (
            <label key={s.section} className={chip}>
              <input
                type="checkbox"
                checked={chosen.includes(s.section)}
                onChange={() => setChosen(toggle(chosen, s.section))}
                className="accent-crayon size-5"
              />
              <span>
                <span className="font-semibold">
                  {i + 1}. {s.language === "hi" ? "Hindi: " : ""}
                  {s.name}
                  {s.nativeName ? (
                    <span lang="hi" className="font-normal">
                      {" "}
                      ({s.nativeName})
                    </span>
                  ) : null}
                </span>{" "}
                <span className="text-pencil text-[0.9rem]">target {s.target}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset className="paper p-5">
          <legend className="sr-only">Age group</legend>
          <h2 className="mb-3 text-[1.25rem]">Age group</h2>
          <div className="flex flex-wrap gap-2">
            {AGES.map(([v, l]) => (
              <label key={v} className={chip}>
                <input
                  type="radio"
                  name="age"
                  checked={ageGroup === v}
                  onChange={() => setAgeGroup(v)}
                  className="sr-only"
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="paper p-5">
          <legend className="sr-only">How many per section</legend>
          <h2 className="mb-3 text-[1.25rem]">How many per section</h2>
          <div className="flex flex-wrap items-center gap-2">
            {COUNTS.map((c) => (
              <label key={c} className={chip}>
                <input
                  type="radio"
                  name="count"
                  checked={countMode === c}
                  onChange={() => setCountMode(c)}
                  className="sr-only"
                />
                {c === "target" ? "Up to target" : c === "custom" ? "Custom" : c}
              </label>
            ))}
            {countMode === "custom" ? (
              <label className="flex items-center gap-2">
                <span className="sr-only">Custom number per section</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={custom}
                  onChange={(e) => setCustom(Number(e.target.value))}
                  className="border-edge min-h-10 w-24 rounded-lg border-2 px-2"
                />
              </label>
            ) : null}
          </div>
        </fieldset>

        <fieldset className="paper p-5">
          <legend className="sr-only">Themes</legend>
          <h2 className="mb-3 text-[1.25rem]">Picture themes</h2>
          <label className={`${chip} mb-2 inline-flex`}>
            <input
              type="checkbox"
              checked={allThemes}
              onChange={() => setAllThemes(!allThemes)}
              className="accent-crayon size-5"
            />
            All themes
          </label>
          {!allThemes ? (
            <div className="mb-2">
              <AllButtons
                what="themes"
                chosen={themes.length}
                total={THEMES.length}
                onAll={() => setThemes([...THEMES])}
                onNone={() => setThemes([])}
              />
            </div>
          ) : null}
          {!allThemes ? (
            <div className="flex flex-wrap gap-2">
              {THEMES.map((t) => (
                <label key={t} className={chip}>
                  <input
                    type="checkbox"
                    checked={themes.includes(t)}
                    onChange={() => setThemes(toggle(themes, t))}
                    className="accent-crayon size-5"
                  />
                  <span className="capitalize">{t}</span>
                </label>
              ))}
            </div>
          ) : null}
          <p className="text-pencil mt-2 text-[0.9rem]">
            Letters, shapes and mazes don’t use themes and are always included.
          </p>
        </fieldset>

        <fieldset className="paper p-5">
          <legend className="sr-only">When ready</legend>
          <h2 className="mb-3 text-[1.25rem]">When they’re made</h2>
          <div className="flex flex-col gap-2">
            <label className={chip}>
              <input
                type="radio"
                name="publish"
                checked={!publish}
                onChange={() => setPublish(false)}
                className="accent-crayon size-5"
              />
              Send to the review queue
            </label>
            <label className={chip}>
              <input
                type="radio"
                name="publish"
                checked={publish}
                onChange={() => setPublish(true)}
                className="accent-crayon size-5"
              />
              Publish immediately
            </label>
          </div>
        </fieldset>
      </div>

      <div className="paper flex flex-col gap-3 p-5" aria-live="polite">
        {estimate && chosen.length ? (
          <>
            <p className="text-[1.15rem]">
              This will create about <strong>{estimate.total.toLocaleString("en-GB")} sheets</strong>, ~
              {estimate.minutes} {estimate.minutes === 1 ? "minute" : "minutes"}.
            </p>
            {estimate.short.length ? (
              <ul className="text-pencil text-[0.95rem]">
                {estimate.short.map((s) => (
                  <li key={s.section}>
                    {s.name}: {s.planned} of {s.wanted} ({s.reason})
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="text-pencil">{chosen.length ? "Working out how many…" : "Pick at least one section."}</p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            pending={pending}
            disabled={!estimate?.total || !chosen.length}
            onClick={() => begin(() => startGenerationAction(input))}
          >
            Generate
          </Button>
          <Button type="button" variant="secondary" pending={pending} onClick={() => begin(seedLibraryAction)}>
            Seed 1,000 sheets
          </Button>
        </div>
        <p className="text-pencil text-[0.9rem]">
          “Seed 1,000 sheets” fills every section up to its target and publishes them. Existing sheets are never
          duplicated.
        </p>
      </div>
    </div>
  );
}
