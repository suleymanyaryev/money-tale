# Write the feature scope document

Type: task
Status: open
Blocked by: 01, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14

## Question

Write `docs/planning/feature-scope.md` from the resolved tickets: how the app is used, every feature with its user stories and rules, and what is in version 1 or later. It replaces `docs/planning/version-1-scope.md`. The user reviews it.

From "One-line entry syntax": the full marker table and examples are in that ticket's answer and go into the document as they are.

From "Keyboard multi-add grid": the entering place (grid, quick line below it, receipt start and close, selected and edited cells, suggestions, total check, saving) goes into the document as user stories; shortcut keys are not named. The prototype is at `.scratch/version-1-plan/prototypes/keyboard-multi-add.html`.

From "Reports in version 1": one report page (period, filters, one group-by field, expense or income switch) goes in as user stories, with the three charts and the list of what is later.

From "Backup and restore": backup, restore (summary, safety copy, old and new files), the reminder, the offer after saving the grid and CSV export of the search result go in as user stories; automatic backup, a password and photos in the backup are later.

From "Receipt scanning": scanning goes in as user stories (start from the grid, several images and receipts, matching by printed text, "check this" marks, the photo beside the grid, kept photos and their export, own key, what is sent). Phone scanning and a photo queue are later, with sync.

From "MoneyLover import": the import goes in as user stories (date range, preview, the tag table, shop and product ticks, category rules, pairing transfers, picking people for debts, the balance check that sets opening balances, removing an import and running it again). It is built for the user's own note habits and is the last thing in version 1.

From "Room for later versions": the settings page lists the main currency (locked once a transaction exists) and own rates as data, and the API key, "keep receipt photos", theme and backup reminder days as device settings. The later-versions part names sync (first device uploads, later devices replace their data), event budgets and pages, monthly budgets per category, and recurring entries that propose a transaction to confirm.
