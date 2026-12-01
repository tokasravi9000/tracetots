---
title: Regions & pricing
order: 14
---
## Regions

Defined in `src/config/regions.ts` (add a region there, its prices in `src/config/prices.ts` and a flag in `src/components/region/flag.tsx`). All region and currency logic is in `src/lib/region/` (tested in `region.test.ts`).

| Region | Currency | Paper | Spelling | Class names (3–4 / 4–5 / 5–6 / 6–7) | Payments |
|---|---|---|---|---|---|
| UK | GBP £ | A4 | en-GB | Nursery / Reception / Year 1 / Year 2 | Stripe |
| USA | USD $ | US Letter | en-US | Preschool / Pre-K / Kindergarten / Grade 1 | Stripe |
| EU | EUR € | A4 | en-GB | Preschool / Kindergarten / Pre-primary / Class 1 | Stripe |
| India | INR ₹ | A4 | en-IN | Nursery / LKG / UKG / Class 1 | Razorpay |

Internally there is one age-group key (`AGE_3_4` … = grade slugs `3-4` …); only the label changes. US and EU names follow the real school ages (US Kindergarten is age 5–6, so "Grade 1" is used for 6–7).

## Detection and switching

- `proxy.ts`: on the first visit (no `tt-region` cookie) the region comes from the visitor's country (GB → UK in GBP, EU member states → EU in EUR, IN → India in INR, US and **every other country → USA in USD**); the old `tt-currency` cookie and the browser language are fallbacks. The cookie is added to that first request too.
- **Where the country comes from:** `requestCountry()` in `src/lib/region/index.ts` reads the host's geo header, first match wins: `x-vercel-ip-country` (Vercel), `cf-ipcountry` (Cloudflare), `cloudfront-viewer-country` (AWS), `x-appengine-country`, `fastly-geo-country`, `x-country-code` (your own proxy). `XX` (unknown) and `T1` (Tor) count as no country. No IP lookup service is called, so no visitor data leaves our host.
- **Auto vs picked:** a detected region is marked with the `tt-region-auto=1` cookie and keeps following the location on later visits (e.g. a first guess from the browser language gets corrected, a traveller sees local prices). Picking a region in the switcher, or signing in with a region saved in the profile, removes the marker, and location then never changes it.
- **Testing locally:** set `DEV_GEO_COUNTRY=IN` (any country code) in `.env` and restart the dev server; ignored in production. Delete the `tt-region` cookies to start as a new visitor.
- Signed-in users: `User.region` (region code) and `paperSize`. On sign-in (`events.signIn` in `src/lib/auth/index.ts`) the profile region wins and is copied into the cookie; old country codes are normalised.
- Switcher: `RegionSwitcher` (header and footer, SVG flags). It writes the cookie in the browser (labels change at once via `useRegion`), then `setRegionAction` saves the cookie and, for signed-in users, the profile region and default paper. Setting a cookie in a server action re-renders the current page, so prices update without leaving it.
- Region-specific words inside cached pages are small client components (`src/components/region/regional-text.tsx`): `<Sp>` (colour → color for USA), `<GradeName>`, `<AgeLabel>`, `<GradeOptions>`. Before hydration they show the neutral/British text.
- Downloads: the US Letter PDF of every English sheet is rendered with American spelling (`americanize()` in `src/lib/generators/common.ts`); A4 keeps British spelling. Users can still pick the other paper size.

## Regional prices

Clean local prices, **not exchange-rate conversions**. Defaults in `src/config/prices.ts`; Admin → **Plans & prices** (`/admin/prices`) saves overrides in `RegionPrice` (cache tag `prices`).

| Item | UK | USA | EU | India |
|---|---|---|---|---|
| Premium monthly | £3.99 | $4.99 | €4.49 | ₹149 |
| Premium yearly | £39 | $49 | €44 | ₹1,490 |
| School yearly | £179 | $219 | €199 | ₹9,999 |
| Small pack | £2.49 | $2.99 | €2.79 | ₹99 |
| Medium pack (not in the brief) | £3.49 | $3.99 | €3.79 | ₹199 |
| Workbook | £3.99 | $4.99 | €4.49 | ₹149 |
| Big bundle | £6.99 | $7.99 | €7.49 | ₹299 |

Pack price tiers map to items: `small`, `medium`, `workbook`, `large` (Big bundle).

## Checkout

- India → Razorpay in INR; UK/USA/EU → Stripe in GBP/USD/EUR. Recurring provider prices are created automatically at the first checkout (Stripe lookup key `tt_<item>_<cur>_<amount>`, Razorpay plan) and saved on the `RegionPrice` row for that amount; `STRIPE_PRICE_<ITEM>_<CUR>` in `.env` overrides.
- **Region abuse:** the switcher only changes the prices shown. `checkCheckoutCurrency()` compares the currency with the billing country: before checkout the connection country is used and a mismatch shows a friendly message with the correct local price ("Show UK prices"); for card currencies the visitor can confirm a billing address in that region; rupees are India only. After payment the webhook records `Payment.billingCountry` (Stripe billing address; Razorpay international flag) and flags `countryMismatch` for review in Admin → Billing.
- Existing subscriptions keep their currency and price: `Subscription.priceAmount/priceCurrency`, and the provider keeps charging the price it was created with.

## Tax

UK and EU prices include VAT, India includes GST, USA prices are before sales tax ("+ tax where applicable"). Stripe sessions collect the billing address and set `tax_behavior` (inclusive / exclusive). **Stripe Tax** turns on with `STRIPE_TAX=on` after setting it up in the Stripe dashboard (Stripe charges a small fee per transaction for it, so it is off by default). Ask an accountant to confirm VAT/GST registration before going live.

## SEO

`/uk`, `/us`, `/eu`, `/in` landing pages (local class names, paper, prices) with hreflang alternates (`en-GB`, `en-US`, `en`, `en-IN`, `x-default` → `/`). Worksheet URLs are the same for every region (one canonical).

## How to test

```bash
npm test                                   # region.test.ts: detection, switching, prices, checkout currency
npm run billing:simulate -- --provider=stripe --currency=GBP --country=US --user=<email> --scenario=pack --pack=<slug>
# → the payment is saved with billingCountry=US and flagged in Admin → Billing
```

## Hindi worksheets: India only
- Visitors whose region is **India** see Hindi everywhere. Everyone else sees English sheets only: no Hindi in the header menu, phone menu, footer, home page block, "New" rows, account picks, `/worksheets` results (no Language filter, no Hindi types), the activity chips (e.g. Swar tracing under Letter tracing, and the "All" count), or the Hindi tab of the name maker.
- The rule lives in one place: `showsHindi()` / `regionLanguages()` in `src/lib/region/index.ts`. Server lists pass `languages` to the queries; client menus use `IndiaOnly` (`src/components/region/india-only.tsx`) or the `indiaOnly` flag in `src/lib/content/nav.ts`.
- A visitor outside India who switches the region to India sees Hindi straight away.
- **Direct links still work** (`/hindi`, Hindi sheet pages, `?script=hi`) and stay in the sitemap: search engines crawl from the USA, and shared links must not break.
- Related sheets on a sheet page are always in that sheet's language.

