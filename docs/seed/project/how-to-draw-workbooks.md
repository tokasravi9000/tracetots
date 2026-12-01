---
title: How to Draw workbooks
order: 21
parent: how-to-draw
---
Built with the [[workbooks]] system (cover with the child's name line, parent guide, contents, "I did it!" tracker, certificate). Defined in `src/lib/workbooks/definitions.ts`.

| Workbook | Pages | Ages | Shown |
|---|---|---|---|
| How to Draw Animals | 30 | 3–6 | always |
| My First Drawing Book – easy shapes | 24 | 3–4 | always |
| How to Draw Things That Go | 20 | 4–6 | always |
| Christmas Drawing Book | 12 | 3–6 | 1 Nov – 31 Dec, all regions |
| Diwali Drawing Book | 12 | 3–5 | 20 Sep – 20 Nov, India and UK |
| Autumn (Halloween) Drawing Book | 12 | 3–6 | 1 Sep – 5 Nov, UK, USA, EU |
| Summer Drawing Book | 12 | 3–6 | June–August UK, USA, EU; April – mid June India |

Parent guide tip: "Say each step out loud and let your child draw it. It's fine if it looks different: praise the try!" Covers show the book's own drawings.

**A drawing book is only built when all its drawings are reviewed** (`npm run workbooks:build` skips it and says which drawing to review). To check the layout before that: `npm run workbooks:build -- --preview=<folder>` writes A4 PDFs to a folder without saving anything.
