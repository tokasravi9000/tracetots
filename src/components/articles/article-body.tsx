import Image from "next/image";
import Link from "next/link";
import { SheetThumb } from "@/components/sheets/sheet-thumb";
import { articleParts } from "@/lib/articles/content";
import { getEmbedCards, type EmbedCard } from "@/lib/articles/queries";
import { articleLinks, articleProse } from "./article-prose";

/** The article: sanitised HTML chunks with worksheet / pack / workbook / drawing cards in between. */
export async function ArticleBody({ body, lang }: { body: string; lang?: string }) {
  const parts = articleParts(body);
  const cards = await getEmbedCards(parts.flatMap((p) => (p.type === "embed" ? [{ kind: p.kind, slug: p.slug }] : [])));
  return (
    <div lang={lang} className={articleProse}>
      {parts.map((p, i) => {
        if (p.type === "html") return <div key={i} className={articleLinks} dangerouslySetInnerHTML={{ __html: p.html }} />;
        const card = cards.get(`${p.kind}:${p.slug}`);
        return card ? <EmbedCardView key={i} card={card} /> : null;
      })}
    </div>
  );
}

const box = "border-edge bg-sheet my-8 flex items-center gap-4 rounded-lg border-2 p-4 shadow-[3px_3px_0_0_var(--color-edge)] no-underline";

function EmbedCardView({ card }: { card: EmbedCard }) {
  if (card.kind === "worksheet")
    return (
      <div className="my-8 max-w-[15rem] text-[1rem] leading-normal">
        <p className="text-pencil mb-2 text-[0.9rem] font-semibold">Free printable</p>
        <SheetThumb sheet={card.sheet} />
      </div>
    );
  const label = { pack: "Worksheet pack", workbook: "Printable workbook", drawing: "Step-by-step drawing" }[card.kind];
  return (
    <Link href={card.href} className={`${box} group`}>
      {card.kind === "workbook" ? (
        <Image src={`/api/previews/${card.sheetId}`} alt="" width={card.previewWidth} height={card.previewHeight} className="border-edge h-auto w-20 shrink-0 border bg-white" />
      ) : (
        <span aria-hidden="true" className="bg-tint-tracing text-crayon grid size-16 shrink-0 place-items-center rounded-lg text-3xl">
          {card.kind === "pack" ? "▦" : "✎"}
        </span>
      )}
      <span className="flex flex-col">
        <span className="text-crayon text-[0.85rem] font-semibold">{label}</span>
        <span className="font-display group-hover:text-crayon text-[1.15rem] leading-snug font-semibold group-hover:underline">{card.title}</span>
        {"description" in card && card.description ? <span className="text-pencil text-[0.95rem] leading-snug">{card.description}</span> : null}
      </span>
    </Link>
  );
}
