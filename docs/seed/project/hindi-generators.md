---
title: Hindi generators
order: 3
parent: hindi
---
## Sections

Same interface as the English generators (`Generator` with `language: "hi"`, `prepare()` loads the data and the shaper). Code: `src/lib/generators/hindi-letters.ts`, `hindi-words.ts`, `hindi-common.ts`.

| # | Section | Sheets | Ages | Lists used |
|---|---|---|---|---|
| 15 | `hindi-swar` Swar tracing (trace / trace + write) | 26 | Nursery, LKG | swar |
| 16 | `hindi-vyanjan` Vyanjan tracing | 74 | LKG, UKG | vyanjan |
| 17 | `hindi-letter-picture` अ से अनार (2 pictures per letter) | 45 | Nursery (swar), LKG | swar / vyanjan, words.byLetter |
| 18 | `hindi-matra` Matra practice (5 sets each) | 60 | UKG | matras, words.byMatra |
| 19 | `hindi-barakhadi` Barakhadi per consonant | 37 | UKG | vyanjan, matras |
| 20 | `hindi-words` 2- and 3-letter words without matra | 50 | UKG | words.noMatra2 / 3 |
| 21 | `hindi-matching` picture ↔ word, letter ↔ picture | 50 | LKG, UKG | words, letters |
| 22 | `hindi-missing-letter` swar / vyanjan sequence | 30 | LKG, UKG | swar / vyanjan |
| 23 | `hindi-numbers` trace १–२०, names एक–सौ, count and write | 60 | Nursery, LKG, UKG | numbers |
| 24 | `hindi-colouring` picture + Hindi word | 62 | Nursery | words |
| – | Name maker: Hindi tab on `/make/name-tracing` | – | all | – |

**494 sheets** in total. Letter + picture is below its target (100) because only words with a real picture are used: add art and set `art` in `words.json` to make more.

## Making them

```bash
npm run generate:bulk -- --hindi --count=999      # all Hindi sections, every combination
```

Or Admin → Generate → "All Hindi sections". Every sheet records the lists it used (`generationParams.reviewLists`); `reviewed: false` keeps it in the review queue.

## Name maker

`/make/name-tracing?script=hi`: type the name in English (`src/lib/hindi/transliterate.ts` suggests spellings like कबिर / कबीर, अदित्या / आदित्य) or with the on-screen Hindi keyboard. Preview: `POST /api/make/hindi-name/preview` (SVG, rate-limited, no quota). PDF: `POST /api/make/hindi-name` (sign-in + maker quota). The name is never stored or logged.
