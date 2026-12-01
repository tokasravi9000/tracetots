/**
 * Regions: currency, paper, spelling and local grade names. To add a region, add an
 * entry here (and its prices in src/config/prices.ts), then a flag in
 * src/components/region/flag.tsx. Region logic lives in src/lib/region.
 */

export type RegionCode = "uk" | "us" | "eu" | "in";
export type Currency = "GBP" | "USD" | "EUR" | "INR";
/** One internal key per age group. Grade rows use the slug ("3-4"). */
export type AgeGroup = "AGE_3_4" | "AGE_4_5" | "AGE_5_6" | "AGE_6_7";
export type Spelling = "en-GB" | "en-US" | "en-IN";

export const AGE_GROUPS: Record<AgeGroup, { slug: string; min: number; max: number }> = {
  AGE_3_4: { slug: "3-4", min: 3, max: 4 },
  AGE_4_5: { slug: "4-5", min: 4, max: 5 },
  AGE_5_6: { slug: "5-6", min: 5, max: 6 },
  AGE_6_7: { slug: "6-7", min: 6, max: 7 },
};

export type Region = {
  code: RegionCode;
  /** Shown in the switcher. */
  short: string;
  name: string;
  currency: Currency;
  /** Intl locale for numbers and money. */
  locale: string;
  paper: "A4" | "LETTER";
  spelling: Spelling;
  /** hreflang of the region landing page. */
  hreflang: string;
  provider: "stripe" | "razorpay";
  /** true: prices shown include tax (VAT / GST). false: tax is added at checkout (US sales tax). */
  taxIncluded: boolean;
  taxNote: string;
  payNote: string;
  /** Local school names per age group. AGE_6_7 is used when Class 1 sheets arrive. */
  grades: Record<AgeGroup, string>;
};

export const REGIONS: Record<RegionCode, Region> = {
  uk: {
    code: "uk",
    short: "UK",
    name: "United Kingdom",
    currency: "GBP",
    locale: "en-GB",
    paper: "A4",
    spelling: "en-GB",
    hreflang: "en-GB",
    provider: "stripe",
    taxIncluded: true,
    taxNote: "Prices include VAT.",
    payNote: "Pay by card, Apple Pay or Google Pay.",
    grades: { AGE_3_4: "Nursery", AGE_4_5: "Reception", AGE_5_6: "Year 1", AGE_6_7: "Year 2" },
  },
  us: {
    code: "us",
    short: "USA",
    name: "United States",
    currency: "USD",
    locale: "en-US",
    paper: "LETTER",
    spelling: "en-US",
    hreflang: "en-US",
    provider: "stripe",
    taxIncluded: false,
    taxNote: "Prices are before sales tax: + tax where applicable.",
    payNote: "Pay by card, Apple Pay or Google Pay.",
    // US school names by age: Pre-K is usually age 4, Kindergarten 5, Grade 1 age 6.
    grades: { AGE_3_4: "Preschool", AGE_4_5: "Pre-K", AGE_5_6: "Kindergarten", AGE_6_7: "Grade 1" },
  },
  eu: {
    code: "eu",
    short: "EU",
    name: "Europe",
    currency: "EUR",
    locale: "en-IE",
    paper: "A4",
    spelling: "en-GB",
    hreflang: "en",
    provider: "stripe",
    taxIncluded: true,
    taxNote: "Prices include VAT.",
    payNote: "Pay by card, Apple Pay or Google Pay.",
    grades: { AGE_3_4: "Preschool", AGE_4_5: "Kindergarten", AGE_5_6: "Pre-primary", AGE_6_7: "Class 1" },
  },
  in: {
    code: "in",
    short: "India",
    name: "India",
    currency: "INR",
    locale: "en-IN",
    paper: "A4",
    spelling: "en-IN",
    hreflang: "en-IN",
    provider: "razorpay",
    taxIncluded: true,
    taxNote: "Prices include GST.",
    payNote: "Pay with UPI, cards or netbanking.",
    grades: { AGE_3_4: "Nursery", AGE_4_5: "LKG", AGE_5_6: "UKG", AGE_6_7: "Class 1" },
  },
};

export const REGION_CODES = Object.keys(REGIONS) as RegionCode[];
/** Used when the country is unknown or not one of ours (prices in USD). */
export const DEFAULT_REGION: RegionCode = "us";
export const CURRENCIES: Currency[] = ["GBP", "USD", "EUR", "INR"];
export const REGION_FOR_CURRENCY: Record<Currency, RegionCode> = { GBP: "uk", USD: "us", EUR: "eu", INR: "in" };

/** EU member states (ISO 3166-1 alpha-2). */
export const EU_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
]);
