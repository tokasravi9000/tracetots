"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toggleFavoriteAction } from "@/lib/worksheets/actions";

export function RemoveSavedButton({ worksheetId, title }: { worksheetId: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Remove “${title}” from saved`}
      onClick={() =>
        start(async () => {
          await toggleFavoriteAction(worksheetId);
          router.refresh();
        })
      }
      className="text-pencil hover:text-danger min-h-10 self-start rounded-md px-1 text-[0.95rem] font-semibold underline underline-offset-2 disabled:opacity-50"
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
