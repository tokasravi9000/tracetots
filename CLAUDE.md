# TraceTots: notes for Claude

- Printable worksheets for ages 3–6; accounts are adults only. Never store or log a child's name.
- Server logic lives in `src/lib`; keep components small.
- Scripts run with `tsx --conditions=react-server`.
- Hindi: Devanagari must go through HarfBuzz (`src/lib/sheets/devanagari.ts`); never publish sheets from unreviewed Hindi lists; never guess stroke order.
- Internal docs live at `/admin/docs`; their seed sources are in `docs/seed` (`npm run docs:seed`).

## Docs rule

After building or changing any feature, update the matching admin docs page (or its seed source) and add a Changelog entry with date, what changed and why. For agent changes, also update that agent's page and its Change history.
