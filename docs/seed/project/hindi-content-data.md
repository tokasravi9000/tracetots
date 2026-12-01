---
title: Hindi content data
order: 0
parent: hindi
---
## Files

All in `/data/hindi` (defaults, in git):

| File | Content |
|---|---|
| `config.json` | Syllabus switches: include ऋ, include अं अः, include क्ष त्र ज्ञ श्र |
| `swar.json` | अ … अः with roman names and flags |
| `vyanjan.json` | क … ह, plus क्ष त्र ज्ञ श्र (flag `conjunct`) |
| `matras.json` | ा ि ी ु ू ृ े ै ो ौ ं ः with English and Hindi names (आ की मात्रा …) |
| `words.json` | `byLetter` (picture words per letter), `noMatra2`, `noMatra3`, `byMatra`; each word has `meaning` and `art` (picture key `theme/file` or `null` = needs art) |
| `numbers.json` | १–१०० with names एक … सौ |
| `strokes.json` | Stroke order (see [[stroke-order-data]]) |

Each list has `reviewed`, `reviewedBy`, `reviewedAt`.

## Admin edits

Vercel's file system is read-only, so edits from `/admin/hindi` are stored in the **ContentList** table (`key` = `hindi/<list>`), which overrides the file. Loader: `src/lib/hindi/data.ts` (`loadHindiData`, cached 20 s).

- **Mark reviewed** needs the reviewer's name. Un-marking sends published sheets that use the list back to the review queue.
- **Edit list (JSON)** is validated (`src/lib/hindi/actions.ts`): Devanagari only in Hindi fields, picture keys like `fruits/apple`, 100 numbers, and every word in a matra list must contain that matra. `src/lib/hindi/data.test.ts` checks the default files the same way. Saving makes the list unreviewed.
- After editing, rebuild the affected sheets: `npm run sheets:rebuild -- --section=hindi-words`. A sheet whose word was removed fails the rebuild ("inputs no longer match"): reject it in the review queue.

## Draft status

The first draft was written by the developer (Claude) from standard school word lists. **None of it is reviewed.** Some spellings vary by region (छह / छः, चवालीस / चौवालीस); the reviewer decides.
