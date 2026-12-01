import type { RegionCode } from "@/config/regions";
import { REGIONS } from "@/config/regions";
import { getPriceTable, priceLabel, yearlyMonthsFree } from "@/lib/region/prices";

/** Premium prices on a region landing page (cached; refreshed when admins save prices). */
export async function RegionPrices({ code }: { code: RegionCode }) {
  const t = await getPriceTable();
  const r = REGIONS[code];
  return (
    <p className="mt-2 text-[1.1rem]">
      Premium: <strong>{priceLabel(t.premium_month[code], code)}</strong> a month or <strong>{priceLabel(t.premium_year[code], code)}</strong> a year (
      {yearlyMonthsFree(t, code)} months free). Workbooks from {priceLabel(t.workbook[code], code)}. <span className="text-pencil">{r.taxNote}</span>
    </p>
  );
}
