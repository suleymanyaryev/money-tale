# 02: Try the reader's suggestions with real names

**What to build:** The test of the reader sent no names, so nobody has seen how well a model picks from my own items, products, categories and shops. Before the proposal's rows are built on those suggestions, the prototype script runs once with my real names and my real receipts, and the prompt is changed where the suggestions are poor.

This ticket needs the user: a backup file exported from the app (for the names) and a key for the endpoint to try. Ask for both at the start, with the paths and the name of the environment variable; never write a key or a name from the backup into a tracked file.

Spec: `../spec.md` (Further Notes, "To do first in the build", point 2; "The reader"). Script: `../prototype/run.ts` (it takes `names.json`).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The script sends the names of items, products, categories and shops; `names.json` and the prompt gain the shops
- [x] The categories are sent as they are typed in a cell: only active ones, without Transfer, Debt and Correction, and one whose name another shares as its path (`Food/Bread`)
- [x] The 13 receipts in `docs/receipts/` (14 photos: `4.1` and `4.2` are one long receipt, sent as one request) are read once with the names, on the model the user names (or `claude-sonnet-5-6` when none is named)
- [x] For each receipt it is written down how many lines got an item, a product and a category, how many of those are right as far as can be judged, how many names were invented (not in the lists), and whether the shop was picked from the list
- [x] The time and the tokens of a scan with the names are compared with the run without them
- [ ] Where suggestions are poor, the prompt is changed and the affected receipts are read again; the final prompt is in `../prototype/reader.ts`
- [x] The findings are added to `../prototype/RESULTS.md` under their own heading, with no line item, name or other content of a receipt or of the backup
- [x] What tickets 03, 06 and 12 must take over from this (prompt wording, a limit on the number of names, a field the shape lacks) is written at the end of this ticket under `## Answer`

## Answer

Run on 2026-12-30 with **made-up names**, since the user has no backup with enough data and chose that. So it is still not seen how the reader does with the user's own names. The numbers are in `../prototype/RESULTS.md`, "The run with names".

- **How it ran:** through the app's own `readReceipt`, `scanNames`, `proposedHeader` and `proposedFields`, on `claude-sonnet-5-6`, by a script that is thrown away. `../prototype/run.ts` and `reader.ts` are as they were.
- **What came out:** of 81 lines 56 got an item (49 right, 4 debatable, 3 wrong), 3 a product (all right) and 81 a category (80 right). No name was invented. Numbers, totals and dates were all right. No row ends "to finish".
- **What changed in `src/features/scanning/logic/prompt.ts`:** the unit belongs to the quantity and never to a pack size, and the item is what the goods are, not what they are made of. The wrong units went from 14 to 0, and the wrong items from 3 to 1.
- **The check, the type `Reading` and the request are unchanged.** The shape lacks no field. No limit on the number of names is needed: 150 names cost about 1,000 tokens.

Deviations:

- The final prompt is in `prompt.ts` and not in `../prototype/reader.ts`, so that criterion is met in the app and not ticked as written.
- Only the affected receipts were read again. The nine others were not read with the final prompt.
- The prompt got no test of its own: a test of its wording would only repeat it. The test that a scan sends the four lists still covers it.
- The categories were made by `insertStartingCategories` and `scanNames`, not read with `readScanLists` from a database. "Commission" and the income categories are sent too, as the spec allows.

For later work, not changed here: a scan with no earlier matches proposes many new items named by the whole printed text (27 of 81 lines, up to 227 letters).
