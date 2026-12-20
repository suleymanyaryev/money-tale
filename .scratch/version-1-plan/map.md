# Version 1 plan

Label: wayfinder:map

## Destination

Three documents, made in this order, after which nothing is left to decide before building milestone 2:

1. `docs/planning/feature-scope.md`: how the app is used, every feature with user stories, and the split into version 1 and later.
2. `docs/planning/data-model.md`: every version 1 table down to columns and types, with proof that later features only add tables and columns.
3. `docs/milestones/` rewritten from those two.

Version 1 is the smallest app that replaces MoneyLover every day. Its test: an evening with 4 long receipts takes about 15 minutes, not 1 to 1.5 hours.

## Notes

- Domain: personal finance for one user. The real habits are in `docs/old-app/how-i-record-transactions.md`; read it before any ticket.
- The old app is evidence of habits, not a model to copy. Keep a pattern only when it is still the best way; otherwise propose a better one, judged on two things: faster and clearer to use, and data that stays structurally sound (no meaning hidden in free text, no duplicated facts).
- Every grilling ticket uses the `grilling` and `domain-modeling` skills. Resolved terms go into `GLOSSARY.md` as they are settled.
- This effort ends in documents, so its last tickets write them. No application code and no implementation details (components, libraries, layouts). Behaviour is described as user stories and rules.
- A released table or column can never be renamed or removed. Design columns for version 1 in full; for later versions only show what they add.
- Questions to the user: one numbered list, each with a recommended default.
- Settled while charting:
  - In version 1: recording, transfers, keyboard multi-add, backup, products with quantity and price history, people and debts, reports, receipt scanning (after all other recording features), MoneyLover import (last).
  - Later versions: sync between devices, event budgets and event pages, budgets, recurring entries. The phone holds its own data until sync exists; viewing on the phone is rare and optional.

## Decisions so far

- [PowerSync schema constraints](issues/02-powersync-schema-constraints.md): sync later means a second table per entity plus a copy; no constraints or foreign keys, only text, integer and real columns; photos live outside rows; balances are computed, not stored.
- [Kinds of labels: tags, places, people, events](issues/03-kinds-of-labels.md): category, item, person, event, tag and shop are separate fields; the note is free text only; the event field and list are in version 1; the one-line form is a shorthand over the fields.
- [Evening session and phone use](issues/01-evening-session-and-phone-use.md): a receipt is a group with shared date, wallet, shop and tags; one place for expenses, income and transfers; lines without a category are saved as "to finish"; optional balance check; search with a filter per field; phone quick add waits for sync.
- [Transaction shape](issues/04-transaction-shape.md): no item lines inside a transaction; a receipt is an optional group and every line stores its own values; paid amount plus optional price before discount; refund mark; optional period; date without time.
- [Wallets, transfers, exchange and corrections](issues/05-wallets-transfers-corrections.md): a wallet is a name, a currency and an opening balance; a transfer is two linked transactions entered once, with an optional fee; the user's own rates, no fetching; an optional original amount; "count the wallet" makes a correction.
- [Products, quantity, units and price history](issues/06-products-quantity-price-history.md): optional quantity, unit and size on a transaction; built-in measures and a grown list of counted units; a product is an optional exact thing under one item; a shop is a name; price history is a page per item, compared per comparable unit.
- [People and debts](issues/07-people-and-debts.md): no debt record; a debt transaction is a normal transaction in the built-in category Debt with one person and a stored direction; the debt per person and currency is computed; forgiving and "someone paid for me" are pairs of ordinary transactions.
- [Categories: structure and starting list](issues/08-categories.md): every category is an expense or an income category, fixed once used; two levels with an icon each and a colour per top level; four built-in categories outside the tree; created only on the categories page; the starting list and where the old categories go.
- [One-line entry syntax](issues/09-one-line-entry-syntax.md): the quick line is one input whose text is not kept; a marker per frequent field, `name:value` for rare ones, bare text for the item and a bare number for the amount; a sign only for debts; `>` between wallets for a transfer; unreadable lines are not saved.
- [Keyboard multi-add grid](issues/10-keyboard-multi-add.md): rows are a grid with the quick line fixed below; cells are selected with arrows or `hjkl` and edited on Enter; one key starts and closes a receipt; rare fields share one "More" field; every row saves at once and unsent quick-line text is kept.
- [Reports in version 1](issues/11-reports.md): one report page with a period, the search filters, one group-by field and an expense or income switch; totals in the main currency beside the previous period; three charts; nothing new is stored.
- [Backup and restore](issues/12-backup-and-restore.md): one readable JSON file with every table and the data settings, no API key and no photos; restore replaces everything after a summary and a downloaded safety copy; a reminder and an offer after the evening session; CSV export of the search result.
- [Receipt scanning](issues/13-receipt-scanning.md): a scan fills the multi-add grid on the laptop from image files; a line is matched by its printed text at the same shop, kept on the transaction; the photo is kept and exported apart from the backup; an AI model with the user's own key, nothing offline.
- [MoneyLover import](issues/14-moneylover-import.md): a page in the app that adds the whole old history after a preview; one table checked once turns old tags into items, people, events and tags; each transaction remembers its import, so an import can be removed and run again; balance differences become opening balances.
- [Room for later versions](issues/15-room-for-later-versions.md): no later feature changes a version 1 table; link tables for people and tags, a table per kind, created time for day order, data settings apart from device settings, a locked main currency; budgets and recurring entries are new tables.
- [Write the feature scope document](issues/16-feature-scope-document.md): `docs/planning/feature-scope.md` is written and replaces `version-1-scope.md`; where tickets disagreed it follows the later one.
- [Write the data model document](issues/17-data-model-document.md): `docs/planning/data-model.md` lists every version 1 table with columns and types; the amount is signed, a transfer is a shared id with no table, and later features only add.
- [Milestone order and rewrite](issues/18-milestones-rewrite.md): fifteen milestones in `docs/milestones/`; the entering place is built early and grows; daily use starts after milestone 11 (backup); then scanning, price history, reports and the import last.

## Not yet specified

## Out of scope

- What the sync backend is and who hosts it: a choice for the effort that builds sync. Its effect on the schema is settled in "PowerSync schema constraints" and "Room for later versions".

- Implementation details: components, libraries, screen layouts, code.
- Building sync, event budgets and event pages, budgets and recurring entries. Only the room they need in the schema is in scope.
- The iOS and desktop apps.
