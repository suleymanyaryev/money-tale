# 02: Try the reader's suggestions with real names

**What to build:** The test of the reader sent no names, so nobody has seen how well a model picks from my own items, products, categories and shops. Before the proposal's rows are built on those suggestions, the prototype script runs once with my real names and my real receipts, and the prompt is changed where the suggestions are poor.

This ticket needs the user: a backup file exported from the app (for the names) and a key for the endpoint to try. Ask for both at the start, with the paths and the name of the environment variable; never write a key or a name from the backup into a tracked file.

Spec: `../spec.md` (Further Notes, "To do first in the build", point 2; "The reader"). Script: `../prototype/run.ts` (it takes `names.json`).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The script sends the names of items, products, categories and shops; `names.json` and the prompt gain the shops
- [ ] The categories are sent as they are typed in a cell: only active ones, without Transfer, Debt and Correction, and one whose name another shares as its path (`Food/Bread`)
- [ ] The 13 receipts in `docs/receipts/` (14 photos: `4.1` and `4.2` are one long receipt, sent as one request) are read once with the names, on the model the user names (or `claude-sonnet-5-6` when none is named)
- [ ] For each receipt it is written down how many lines got an item, a product and a category, how many of those are right as far as can be judged, how many names were invented (not in the lists), and whether the shop was picked from the list
- [ ] The time and the tokens of a scan with the names are compared with the run without them
- [ ] Where suggestions are poor, the prompt is changed and the affected receipts are read again; the final prompt is in `../prototype/reader.ts`
- [ ] The findings are added to `../prototype/RESULTS.md` under their own heading, with no line item, name or other content of a receipt or of the backup
- [ ] What tickets 03, 06 and 12 must take over from this (prompt wording, a limit on the number of names, a field the shape lacks) is written at the end of this ticket under `## Answer`
