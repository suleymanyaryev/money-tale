# Milestone order and rewrite

Type: grilling
Status: resolved
Blocked by: 16, 17

## Question

In what order is version 1 built, and what does each milestone deliver?

Fixed so far: receipt scanning comes after all other recording features; MoneyLover import is last. Decide where daily use starts, then rewrite `docs/milestones/` with user stories, exclusions and a "done when" list per milestone, and update the agreed rules in its README.

From "Write the data model document": `docs/planning/data-model.md` lists every table. A milestone releases only the tables its features need; a table or column is added to the released list in `src/db/schema.test.ts` when its milestone ships. The built-in categories and measures have fixed ids and are seeded with the first milestone that uses them.

## Answer

Resolved 2026-12-20 with the user, who accepted every recommended answer.

Decisions:

- Daily use starts after every typed recording feature and backup are built (milestone 11), not earlier, so nothing recorded is poorer than in MoneyLover and nothing hides in the note.
- The entering place is built early (milestone 4) with the basic fields and grows: milestones 5 to 9 add their fields to the row, the quick line and a list page.
- The order: 1 App shell (done); 2 Wallets, currencies and rates; 3 Categories; 4 Entering single lines; 5 People, events, tags and shops; 6 Receipts; 7 Quantity, units and products; 8 Transfers and money details; 9 Debts, balance check and corrections; 10 Finding and fixing; 11 Backup, restore and CSV export; 12 Receipt scanning; 13 Price history; 14 Reports; 15 MoneyLover import.
- Backup is built once, in milestone 11. From milestone 12 on, every milestone must put its new tables and columns in the backup.
- Hosting, left open by milestone 1, is finished in milestone 11.
- The phone rule for every milestone: pages open and are readable at phone width; entering and editing are made good on the laptop only.
- The README no longer restates product rules. It links to `feature-scope.md` and `data-model.md`.
- Version 1 is finished when milestone 15 is done and the scanned evening with 4 long receipts takes about 15 minutes. The evening is timed twice: typed (milestone 11) and scanned (milestone 12).
- A milestone file holds: goal, stories (copied from the scope), links to the rules, not included, done when, tables released.
- Each milestone lists exactly the tables and columns it releases. `transactions` starts with ten columns in milestone 4.
- Milestones 12 to 15 can change with real use. Fixed: scanning after every typed recording feature, import last.

Done:

- `docs/milestones/README.md` rewritten; files 02 to 15 written; the eleven old files 02 to 12 deleted; `01-app-shell.md` kept, with a note that hosting moved to milestone 11.
- Pointers to "agreed product rules" in `AGENTS.md`, `README.md` and `docs/agents/domain.md` now point at `docs/planning/feature-scope.md`.

Placed while writing, not asked one by one:

- Every discount (the receipt discount, `was:`, `-10%`) is in milestone 6, because a receipt discount is stored as each line's `price_before_discount`. Milestone 7 keeps quantity, units, products and `*` price per unit.
- Built-in rows: the six measures in milestone 7; `transfer` and `commission` in milestone 8; `debt` and `correction` in milestone 9.
- `import_id` on every table is released in milestone 15.
- The import's last date is the day before daily use started.
