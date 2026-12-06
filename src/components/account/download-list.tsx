import Image from "next/image";
import Link from "next/link";
import type { getDownloadHistory } from "@/lib/worksheets/user-queries";

type Item = Awaited<ReturnType<typeof getDownloadHistory>>["items"][number];

const MAKER = {
  NAME_TRACING: { title: "Name tracing sheet", href: "/make/name-tracing", again: "Make another" },
  COUNTING: { title: "Counting sheet", href: "/make/counting", again: "Make another" },
  MATHS: { title: "Maths sheet", href: "/make/maths", again: "Make another" },
} as const;

const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Download history rows. "Download again" re-opens the sheet and starts the download. */
export function DownloadList({ items }: { items: Item[] }) {
  if (!items.length) {
    return (
      <div className="paper p-6">
        <p className="font-semibold">No downloads yet.</p>
        <p className="text-pencil mt-1">
          Find a sheet in the{" "}
          <Link href="/worksheets" className="text-crayon font-semibold underline">
            worksheet library
          </Link>{" "}
          or make one with your child’s name.
        </p>
      </div>
    );
  }
  return (
    <ul className="divide-edge border-edge divide-y divide-dashed border-y border-dashed">
      {items.map((d) => {
        const maker = d.kind !== "LIBRARY" ? MAKER[d.kind] : null;
        const paper = d.paperSize === "LETTER" ? "US Letter" : "A4";
        return (
          <li key={d.id} className="flex items-center gap-4 py-3">
            <div className="w-14 shrink-0">
              {d.sheet ? (
                <Image
                  src={`/api/previews/${d.sheet.id}`}
                  alt=""
                  width={d.sheet.previewWidth}
                  height={d.sheet.previewHeight}
                  sizes="56px"
                  className="border-edge h-auto w-full border bg-white"
                />
              ) : (
                <div
                  className="border-edge bg-tint-tracing font-display text-crayon flex aspect-[1/1.414] items-center justify-center rounded border text-xl font-bold"
                  aria-hidden="true"
                >
                  {maker ? "✎" : "?"}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {d.sheet?.title ?? maker?.title ?? "A sheet that is no longer available"}
              </p>
              <p className="text-pencil text-[0.95rem]">
                {date(d.createdAt)} · {paper}
              </p>
            </div>
            {d.sheet ? (
              <Link
                href={`/worksheet/${d.sheet.slug}?download=${d.paperSize}`}
                className="border-edge hover:border-crayon hover:text-crayon shrink-0 rounded-lg border-2 px-3 py-2 font-semibold"
              >
                Download again
              </Link>
            ) : maker ? (
              <Link
                href={maker.href}
                className="border-edge hover:border-crayon hover:text-crayon shrink-0 rounded-lg border-2 px-3 py-2 font-semibold"
              >
                {maker.again}
              </Link>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
