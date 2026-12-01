import type { Currency } from "@/config/pricing";
import { REGIONS, REGION_FOR_CURRENCY } from "@/config/regions";
import { Flag } from "@/components/region/flag";
import { RegionSwitcher } from "@/components/region/region-switcher";

/** "Prices for 🇬🇧 United Kingdom (GBP)" + the region dropdown. */
export function CurrencySwitch({ currency }: { currency: Currency }) {
  const r = REGIONS[REGION_FOR_CURRENCY[currency]];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-2">
        <Flag code={r.code} />
        Prices for <strong>{r.name}</strong> in {r.currency}
      </span>
      <RegionSwitcher placement="header" />
    </div>
  );
}
