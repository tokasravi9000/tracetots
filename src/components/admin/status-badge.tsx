import type { WorksheetStatus } from "@/generated/prisma/enums";

const STYLE: Record<WorksheetStatus, [string, string]> = {
  PUBLISHED: ["Published", "bg-tint-counting text-success"],
  DRAFT: ["Draft", "bg-paper text-pencil"],
  PENDING_REVIEW: ["Needs review", "bg-[#fff3c4] text-[#7a5b00]"],
  REJECTED: ["Rejected", "bg-[#fdecea] text-danger"],
};

export function StatusBadge({ status }: { status: WorksheetStatus }) {
  const [label, cls] = STYLE[status];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.85rem] font-semibold whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}
