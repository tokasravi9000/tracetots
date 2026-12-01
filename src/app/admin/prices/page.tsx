import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionForm } from "@/components/admin/action-form";
import { field } from "@/components/admin/styles";
import { Flag } from "@/components/region/flag";
import { PRICE_ITEMS } from "@/config/prices";
import { REGIONS, REGION_CODES } from "@/config/regions";
import { formatMoney } from "@/lib/region";
import { mergePrices } from "@/lib/region/price-table";
import { saveRegionPricesAction } from "@/lib/region/price-actions";
import { stripeProvider, razorpayProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Plans & prices" };

export default function AdminPricesPage() {
  return (
    <>
      <h1 className="text-[2rem]">Plans &amp; prices</h1>
      <p className="text-pencil mt-1 max-w-3xl">
        Clean local prices per region (not converted from exchange rates). UK and EU prices include VAT, India includes GST, USA
        is before sales tax. Saving changes new checkouts only; existing subscriptions keep their currency and price.
      </p>
      <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
        <Prices />
      </Suspense>
    </>
  );
}

async function Prices() {
  await requireAdmin();
  const rows = await db.regionPrice.findMany();
  const table = mergePrices(rows);
  const ref = (item: string, region: string) => rows.find((r) => r.item === item && r.region === region);
  return (
    <div className="paper mt-6 overflow-x-auto p-5">
      <ActionForm action={saveRegionPricesAction} submitLabel="Save prices" className="flex flex-col gap-4">
        <table className="w-full min-w-[44rem] text-left tabular-nums">
          <thead>
            <tr className="border-edge border-b-2">
              <th className="py-2">Plan / item</th>
              {REGION_CODES.map((c) => (
                <th key={c}>
                  <span className="flex items-center gap-2">
                    <Flag code={c} /> {REGIONS[c].short} ({REGIONS[c].currency})
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PRICE_ITEMS.map(({ item, name, kind }) => (
              <tr key={item} className="border-edge border-b border-dashed">
                <td className="py-2 pr-3">
                  <span className="font-semibold">{name}</span>
                  <span className="text-pencil block text-[0.85rem]">{kind}</span>
                </td>
                {REGION_CODES.map((c) => {
                  const r = ref(item, c);
                  return (
                    <td key={c} className="py-2 pr-3 align-top">
                      <input
                        name={`${item}:${c}`}
                        aria-label={`${name}, ${REGIONS[c].short}, ${REGIONS[c].currency}`}
                        inputMode="decimal"
                        defaultValue={(table[item][c] / 100).toFixed(table[item][c] % 100 ? 2 : 0)}
                        className={`${field} max-w-[8rem]`}
                      />
                      <span className="text-pencil block text-[0.8rem]">
                        {formatMoney(table[item][c], REGIONS[c].currency)}
                        {kind === "subscription" ? (r?.providerRef && r.providerRefAmount === table[item][c] ? " · provider ✓" : " · provider price made at first checkout") : ""}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ActionForm>
      <p className="text-pencil mt-3 text-[0.9rem]">
        Stripe (GBP, USD, EUR): {stripeProvider.configured() ? "connected" : "not set up"} · Razorpay (INR): {razorpayProvider.configured() ? "connected" : "not set up"} ·
        Stripe Tax: {process.env.STRIPE_TAX === "on" ? "on" : "off (set STRIPE_TAX=on after setting up Stripe Tax)"}.
      </p>
    </div>
  );
}
