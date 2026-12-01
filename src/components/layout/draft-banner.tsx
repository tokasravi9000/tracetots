import { env } from "@/lib/env";

/** Shown on legal pages until LEGAL_REVIEWED=true in .env. */
export function DraftBanner() {
  if (env.LEGAL_REVIEWED === "true") return null;
  return (
    <div role="note" className="border-highlight mb-6 rounded-md border-l-4 bg-[#fff8db] px-4 py-3">
      <p className="font-semibold">Draft for review</p>
      <p className="text-[0.98rem]">
        This text is a plain-English draft and has not been checked by a lawyer yet. Set{" "}
        <code>LEGAL_REVIEWED=true</code> to hide this note.
      </p>
    </div>
  );
}
