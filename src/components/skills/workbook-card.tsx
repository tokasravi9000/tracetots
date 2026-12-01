import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { PackDownload } from "@/components/billing/pack-download";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { getRegion } from "@/lib/region/server";
import { packPriceFor, priceLabel } from "@/lib/region/prices";
import type { WorkbookCard as Card } from "@/lib/skills/queries";

/** First pages fanned out, like an open book. */
export function WorkbookPages({ w, size = "md" }: { w: Card; size?: "sm" | "md" }) {
  return (
    <div className={`bg-tint-colouring relative flex items-end justify-center overflow-hidden rounded-md px-3 pt-4 ${size === "sm" ? "h-52" : "h-72"}`}>
      {Array.from({ length: w.previewPages }, (_, i) => (
        <Image
          key={i}
          src={`/api/workbooks/${w.sheetId}/pages/${i + 1}`}
          alt={i === 0 ? `Cover of the ${w.title}` : `Page ${i + 1} of the ${w.title}`}
          width={w.previewWidth}
          height={w.previewHeight}
          sizes="140px"
          unoptimized
          className={`border-edge w-[44%] border bg-white shadow-[2px_2px_0_0_var(--color-edge)] ${i === 0 ? "z-10 -translate-y-1" : i === 1 ? "z-[5] -ml-[14%] translate-y-3" : "-ml-[14%] translate-y-6"}`}
        />
      ))}
    </div>
  );
}

/** Price in the visitor's currency + buy button, or a download for owners and Premium members. */
export async function WorkbookBuy({ w }: { w: Card }) {
  const [region, user] = await Promise.all([getRegion(), getCurrentUser()]);
  const ent = await getEntitlements(user?.id);
  const { amount } = await packPriceFor("workbook", region.code);
  if (ent.premium || ent.ownedPackIds.includes(w.packId)) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-success font-semibold">{ent.premium ? "Included in your plan." : "You own this workbook."}</p>
        <PackDownload slug={w.slug} defaultPaper={user?.paperSize ?? region.paper} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p>
        <span className="font-display text-[1.6rem] font-bold">{priceLabel(amount, region.code)}</span>
        <span className="text-pencil"> one-time</span>
      </p>
      <CheckoutButton label={`Buy for ${priceLabel(amount, region.code)}`} returnTo="/workbooks" payload={{ kind: "pack", packId: w.packId, currency: region.currency }} />
      <p className="text-pencil text-[0.9rem]">
        {region.taxNote} Or get every workbook with{" "}
        <Link href="/pricing" className="text-crayon font-semibold underline">
          Premium
        </Link>
        .
      </p>
    </div>
  );
}

export function WorkbookCardView({ w }: { w: Card }) {
  return (
    <article className="paper flex flex-col overflow-hidden" aria-labelledby={`wb-${w.slug}`}>
      <WorkbookPages w={w} />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="bg-ink self-start rounded-full px-2.5 py-0.5 text-[0.8rem] font-bold text-white">★ Included in Premium</span>
        <h2 id={`wb-${w.slug}`} className="text-[1.35rem]">
          {w.title}
        </h2>
        <p lang={w.language === "hi" ? "hi" : undefined} className="font-semibold">
          {w.subtitle}
        </p>
        <p className="text-pencil">{w.description}</p>
        <p className="text-[0.95rem]">
          {w.pageCount} pages · ages {w.ages} · A4 or US Letter
        </p>
        <p className="text-pencil text-[0.9rem]">Cover with space for your child’s name, parent guide, “I did it!” tracker and a certificate.</p>
        <div className="mt-auto pt-3">
          <Suspense fallback={<div className="h-28" />}>
            <WorkbookBuy w={w} />
          </Suspense>
        </div>
      </div>
    </article>
  );
}
