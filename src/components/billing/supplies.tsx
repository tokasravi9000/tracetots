import { getSupplies } from "@/lib/billing/supplies";

export const DISCLOSURE = "We may earn a small commission if you buy through these links. It doesn’t change the price you pay.";

type Item = Awaited<ReturnType<typeof getSupplies>>[number];

export function SupplyCard({ item }: { item: Item }) {
  return (
    <a href={item.url} target="_blank" rel="sponsored noopener noreferrer" className="paper group flex gap-3 p-4 hover:border-crayon">
      {item.imageUrl ? (
        // External product images: plain <img> so any shop's image host works.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" width={56} height={56} className="size-14 shrink-0 rounded object-contain" loading="lazy" />
      ) : (
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded bg-tint-colouring text-2xl">✏️</span>
      )}
      <span>
        <span className="block font-semibold group-hover:text-crayon group-hover:underline">{item.name}</span>
        <span className="block text-[0.95rem] text-pencil">{item.note}</span>
      </span>
    </a>
  );
}

/** "Helpful supplies" on worksheet pages. Hidden for Premium (no shopping links). */
export async function SuppliesBlock({ category }: { category: string }) {
  const items = (await getSupplies(category)).slice(0, 3);
  if (!items.length) return null;
  return (
    <section aria-labelledby="supplies" className="mt-14">
      <h2 id="supplies" className="text-[1.4rem]">
        Helpful supplies
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((i) => (
          <li key={i.id}>
            <SupplyCard item={i} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[0.9rem] text-pencil">{DISCLOSURE}</p>
    </section>
  );
}
