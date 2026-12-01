/**
 * Prices, plans and limits. Change prices HERE (not in components).
 * Regional prices: src/config/prices.ts (+ Admin → Plans & prices). Regions: src/config/regions.ts.
 */

import { REGIONS, REGION_FOR_CURRENCY, CURRENCIES, type Currency } from "./regions";
export { CURRENCIES, type Currency };
export { formatMoney } from "@/lib/region";
export type PlanCode = "FREE" | "PREMIUM" | "SCHOOL";
export type Interval = "month" | "year";

/** Which payment provider handles which currency (Razorpay for INR, Stripe for the rest). */
export const PROVIDER_FOR: Record<Currency, "razorpay" | "stripe"> = Object.fromEntries(
  Object.entries(REGION_FOR_CURRENCY).map(([c, r]) => [c, REGIONS[r].provider]),
) as Record<Currency, "razorpay" | "stripe">;

export const LIMITS = {
  /** Free maker sheets per calendar month (UTC), per maker. */
  freeMakerPerMonth: 3,
  childProfiles: { FREE: 1, PREMIUM: 4, SCHOOL: 4 } as Record<PlanCode, number>,
  /** Teachers per school, including the owner. */
  schoolSeats: 30,
  /** Names per class name-tracing PDF. */
  classNamesMax: 40,
  /** Days a past-due subscription keeps access while the provider retries payment. */
  graceDays: 3,
};

export const PLAN_COPY: Record<PlanCode, { name: string; tagline: string; features: string[] }> = {
  FREE: {
    name: "Free",
    tagline: "Free forever. No card needed.",
    features: [
      "Browse and preview every sheet",
      "Download every free sheet",
      `Name tracing sheet maker: ${LIMITS.freeMakerPerMonth} sheets a month`,
      `Counting sheet maker: ${LIMITS.freeMakerPerMonth} sheets a month`,
      "1 child profile with weekly picks",
      "Save sheets and see your downloads",
    ],
  },
  PREMIUM: {
    name: "Premium",
    tagline: "For families who print a lot.",
    features: [
      "Everything in Free",
      "Download every sheet, including premium sheets and packs",
      "Unlimited name tracing and counting sheets",
      `Up to ${LIMITS.childProfiles.PREMIUM} child profiles with weekly picks for each age`,
      "New premium sheets every day",
      "No shopping links on sheet pages",
    ],
  },
  SCHOOL: {
    name: "School",
    tagline: "For play schools and kindergartens.",
    features: [
      "Everything in Premium",
      `Up to ${LIMITS.schoolSeats} teacher accounts`,
      "Class name tracing: one PDF with a sheet for every child",
      "Your school name and logo in the sheet footer",
      "Invoice with your school details, bank transfer possible",
    ],
  },
};

/** Shown under every price and on invoices. Ask your accountant to confirm VAT/GST handling before going live. */
export const taxNote = (currency: string) => REGIONS[REGION_FOR_CURRENCY[currency as Currency] ?? "us"].taxNote;
/** Seller details printed on invoices. Fill these in before going live. */
export const SELLER = {
  name: "TraceTots",
  address: "Add your business address in src/config/pricing.ts",
  email: "billing@tracetots.example",
  taxId: "",
};
