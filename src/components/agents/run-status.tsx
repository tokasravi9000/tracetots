const STYLE = {
  RUNNING: "bg-tint-tracing text-crayon",
  SUCCEEDED: "bg-tint-counting text-success",
  FAILED: "bg-tint-puzzles text-danger",
  SKIPPED: "bg-paper text-pencil",
} as const;
const LABEL = { RUNNING: "Running", SUCCEEDED: "Succeeded", FAILED: "Failed", SKIPPED: "Skipped" } as const;

export function RunStatus({ status, flagged }: { status: keyof typeof STYLE; flagged?: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={`rounded-full px-2 text-[0.85rem] font-semibold ${STYLE[status]}`}>{LABEL[status]}</span>
      {flagged ? <span className="rounded-full bg-tint-puzzles px-2 text-[0.85rem] font-semibold text-danger">Flagged</span> : null}
    </span>
  );
}

