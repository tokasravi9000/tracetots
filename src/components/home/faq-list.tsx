import { FAQ } from "@/lib/content/faq";

/** Accessible FAQ using native <details>, works without JavaScript. */
export function FaqList({ limit }: { limit?: number }) {
  return (
    <div className="divide-edge border-edge divide-y divide-dashed border-y border-dashed">
      {FAQ.slice(0, limit).map((item) => (
        <details key={item.q} className="group py-1">
          <summary className="font-display hover:text-crayon flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 text-[1.15rem] font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
            {item.q}
            <span
              aria-hidden="true"
              className="text-crayon text-2xl transition-transform group-open:rotate-45 motion-reduce:transition-none"
            >
              +
            </span>
          </summary>
          <p className="text-pencil pb-4">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
