# Money Tale web: milestones

Version 1 is built in these fifteen milestones, in order. The twelfth has two parts. What the app does and why is in [`feature-scope.md`](../planning/feature-scope.md). What it stores is in [`data-model.md`](../planning/data-model.md). A milestone file says which part of those two it delivers; it does not repeat their rules.

On GitHub, the milestone `v1` holds one issue per milestone here. The issues only track status: the plan and its checks stay in these files.

| # | Milestone | Delivers |
|---|---|---|
| 1 | [App shell, offline and database](01-app-shell.md) | An installable app that opens without a connection. Done |
| 2 | [Wallets, currencies and rates](02-wallets-currencies-and-rates.md) | Wallets, opening balances, the main currency, own rates, balances. Done |
| 3 | [Categories](03-categories.md) | The category tree, the starting list, the categories page |
| 4 | [Entering single lines](04-entering-single-lines.md) | The entering place, the quick line, the day's rows, items |
| 5 | [People, events, tags and shops](05-people-events-tags-and-shops.md) | The four fields and the Lists page |
| 6 | [Receipts](06-receipts.md) | Receipts with a header, a total check and discounts |
| 7 | [Quantity, units and products](07-quantity-units-and-products.md) | Quantity, unit, size, products, the last price hint |
| 8 | [Transfers and money details](08-transfers-and-money-details.md) | Transfers with a fee, original amount and rate, refunds, periods |
| 9 | [Debts, balance check and corrections](09-debts-balance-check-and-corrections.md) | Debt transactions, the debt per person, "count the wallet" |
| 10 | [Finding and fixing](10-finding-and-fixing.md) | Search, filters, the "to finish" list, changing many at once |
| 11 | [Backup, restore and CSV export](11-backup-restore-and-csv-export.md) | One backup file, restore, CSV, hosting. **Daily use starts here** |
| 12.1 | [Receipt scanning](12-receipt-scanning.md) | A scan fills the grid |
| 12.2 | [On-device receipt reading](12.2-on-device-receipt-reading.md) | The desktop app on a Mac reads a receipt with no connection and no key. Closed as not built: its early check failed |
| 13 | [Price history](13-price-history.md) | A page per item with its prices over time |
| 14 | [Reports](14-reports.md) | The monthly review: a verdict, the usual, a forecast, the wallets over time |
| 15 | [MoneyLover import](15-moneylover-import.md) | The whole old history |

## How the order was chosen

- **The entering place comes early and grows.** It is the heart of the app and the riskiest part, so milestone 4 builds it with the basic fields. Milestones 5 to 9 each add their fields to the row, to the quick line and to a list page.
- **Daily use starts after milestone 11.** By then every typed recording feature exists, so nothing recorded in Money Tale is poorer than it was in MoneyLover, and nothing has to hide in the note. MoneyLover is used until that day.
- **Backup is built once, just before daily use.** Built earlier, it would be reworked with every new table.
- **Scanning comes right after daily use starts.** It serves the version 1 test most directly. Price history and reports need some weeks of data before they show anything.
- **Milestone 12.2 had no fixed place.** It was to be built any time after 12.1, and only if its early check passed. The check failed in December 2026, so it is closed as not built.
- **Milestones 12 to 15 can change with real use.** Two points stay fixed: receipt scanning comes after every typed recording feature, and the MoneyLover import is last.

## When version 1 is finished

The evening with 4 long receipts is timed twice: typed by hand when daily use starts (after milestone 11), and with scanning after milestone 12.1.

Version 1 is finished when milestone 15 is done and the scanned evening takes about 15 minutes. Milestone 12.2 is closed because its early check failed, so version 1 does not wait for it.

## What a milestone file holds

- **Goal:** one sentence.
- **Stories:** the user stories it delivers, copied from the feature scope. They are the checklist.
- **Rules:** links to the sections of the feature scope that hold the rules. The rules are not copied.
- **Not included:** what a reader could expect here and gets in another milestone.
- **Done when:** checks that are specific to this milestone.
- **Tables released:** the tables and columns from the data model that this milestone creates.

## Tables and columns

- A milestone creates only the tables and columns its features need. `transactions` starts with ten columns in milestone 4 and gets the rest in later milestones. Adding a column later is safe.
- A released table or column is never renamed or removed, so each is created exactly as `data-model.md` describes it.
- When a milestone ships, its tables and columns are added to the released list in `src/db/schema.test.ts`.
- Built-in rows with fixed ids (the four built-in categories and the six measures) are created by the first milestone that uses them.

## Every milestone is done only when

- [ ] Everything new works by keyboard alone, and its shortcuts are listed in the command palette
- [ ] Everything new works with the network off, unless the milestone says otherwise
- [ ] Every page opens and is readable at phone width. Entering and editing are made good on the laptop only
- [ ] It works in light and dark
- [ ] A delete can be undone right after it
- [ ] Data from the previous milestone still opens after the update
- [ ] From milestone 12 on: new tables and columns are in the backup and come back on restore
- [ ] Unit tests cover the money logic, and one Playwright test covers the main flow offline

## Not in version 1

Sync between devices, phone quick add and scanning on the phone, event budgets and event pages, monthly budgets, recurring entries, automatic backup in the web app, saved reports, and the iOS and Android apps. The first version of the desktop app, with its automatic backup, was built beside the milestones. The full list, and what each adds to the tables, is in [Later versions](../planning/feature-scope.md#later-versions) and in [What later versions add](../planning/data-model.md#what-later-versions-add).
