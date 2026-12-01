import { test } from "node:test";
import assert from "node:assert/strict";
import { detectRegion, requestCountry, showsHindi, regionLanguages, parseRegion, regionFromCountry, spell, gradeName, gradeNamesForAges, defaultPaperSize, formatMoney, regionAlternates } from "./index";
import { checkCheckoutCurrency, mergePrices, packItem, planItem, priceLabel, yearlyMonthsFree } from "./price-table";
import { DEFAULT_PRICES } from "@/config/prices";

test("detection: geo country → region", () => {
  assert.equal(regionFromCountry("GB"), "uk");
  assert.equal(regionFromCountry("US"), "us");
  assert.equal(regionFromCountry("DE"), "eu");
  assert.equal(regionFromCountry("IE"), "eu");
  assert.equal(regionFromCountry("IN"), "in");
  assert.equal(regionFromCountry("AU"), "us"); // everything else → USA, USD
  assert.equal(regionFromCountry(null), "us");
});

test("detection order: cookie → old currency cookie → geo → browser language → USA", () => {
  assert.equal(detectRegion({ cookie: "uk", country: "IN" }), "uk");
  assert.equal(detectRegion({ cookie: "nonsense", country: "IN" }), "in");
  assert.equal(detectRegion({ legacyCurrency: "INR", country: "DE" }), "in");
  assert.equal(detectRegion({ country: "FR" }), "eu");
  assert.equal(detectRegion({ acceptLanguage: "en-GB,en;q=0.9" }), "uk");
  assert.equal(detectRegion({}), "us");
});

test("switching: parseRegion accepts codes, old country codes and currencies only", () => {
  assert.equal(parseRegion("EU"), "eu");
  assert.equal(parseRegion("GB"), "uk"); // older profiles stored country codes
  assert.equal(parseRegion("EUR"), "eu");
  assert.equal(parseRegion("<script>"), null);
  assert.equal(parseRegion(""), null);
});

test("paper, grade names and spelling follow the region", () => {
  assert.equal(defaultPaperSize("us"), "LETTER");
  assert.equal(defaultPaperSize("US"), "LETTER");
  assert.equal(defaultPaperSize("uk"), "A4");
  assert.equal(gradeName("4-5", "uk"), "Reception");
  assert.equal(gradeName("5-6", "us"), "Kindergarten");
  assert.equal(gradeName("4-5", "in"), "LKG");
  assert.equal(gradeNamesForAges(3, 5, "uk"), "Nursery, Reception");
  assert.equal(spell("Colour the shapes – Numbers & maths", "us"), "Color the shapes – Numbers & math");
  assert.equal(spell("COLOURING", "us"), "COLORING");
  assert.equal(spell("Colour the shapes", "uk"), "Colour the shapes");
  assert.equal(spell("Colourful", "in"), "Colourful");
});

test("money is formatted per region", () => {
  assert.equal(formatMoney(399, "GBP"), "£3.99");
  assert.equal(formatMoney(4900, "USD"), "$49");
  assert.equal(formatMoney(149000, "INR"), "₹1,490");
  assert.match(formatMoney(449, "EUR"), /€4\.49/);
});

test("price lookup: local prices, admin overrides, bad rows ignored", () => {
  const t = mergePrices([
    { item: "premium_month", region: "uk", amount: 499 },
    { item: "premium_month", region: "xx", amount: 1 },
    { item: "nonsense", region: "uk", amount: 1 },
    { item: "workbook", region: "us", amount: -5 },
  ]);
  assert.equal(t.premium_month.uk, 499);
  assert.equal(t.premium_month.us, DEFAULT_PRICES.premium_month.us);
  assert.equal(t.workbook.us, 499);
  assert.equal(DEFAULT_PRICES.premium_month.uk, 399); // defaults untouched
  assert.equal(planItem("PREMIUM", "year"), "premium_year");
  assert.equal(planItem("SCHOOL", "month"), null);
  assert.equal(packItem("workbook"), "workbook");
  assert.equal(packItem("unknown"), "pack_small");
  assert.equal(priceLabel(t.school_year.in, "in"), "₹9,999");
  assert.equal(yearlyMonthsFree(t, "in"), 2);
});

test("checkout currency must match the billing country", () => {
  assert.deepEqual(checkCheckoutCurrency("GBP", "GB"), { ok: true });
  assert.deepEqual(checkCheckoutCurrency("EUR", "FR"), { ok: true });
  assert.deepEqual(checkCheckoutCurrency("USD", "BR"), { ok: true }); // rest of world pays USD
  assert.deepEqual(checkCheckoutCurrency("INR", null), { ok: true }); // unknown: provider check later
  const cheap = checkCheckoutCurrency("INR", "US");
  assert.equal(cheap.ok, false);
  assert.equal(!cheap.ok && cheap.billingRegion, "us");
  const eu = checkCheckoutCurrency("GBP", "DE");
  assert.equal(!eu.ok && eu.billingRegion, "eu");
});

test("hreflang alternates cover every region plus x-default", () => {
  assert.deepEqual(regionAlternates(), { "en-GB": "/uk", "en-US": "/us", en: "/eu", "en-IN": "/in", "x-default": "/" });
});

test("country comes from any host's geo header; unknown and Tor count as no country", () => {
  const from = (h: Record<string, string>) => requestCountry((n) => h[n]);
  assert.equal(from({ "x-vercel-ip-country": "IN" }), "IN");
  assert.equal(from({ "cf-ipcountry": "gb" }), "GB");
  assert.equal(from({ "cloudfront-viewer-country": "DE" }), "DE");
  assert.equal(from({ "cf-ipcountry": "XX" }), null);
  assert.equal(from({ "cf-ipcountry": "T1", "x-country-code": "FR" }), "FR");
  assert.equal(from({}), null);
  // Anywhere outside UK / EU / India sees US dollars.
  for (const c of ["AU", "CA", "AE", "JP", "BR", "NG", "CH", "NO"]) assert.equal(detectRegion({ country: c }), "us", c);
});

test("Hindi worksheets are listed for India only", () => {
  assert.equal(showsHindi("in"), true);
  for (const c of ["uk", "us", "eu", null] as const) assert.equal(showsHindi(c), false);
  assert.deepEqual(regionLanguages("in"), ["en", "hi"]);
  assert.deepEqual(regionLanguages("uk"), ["en"]);
});
