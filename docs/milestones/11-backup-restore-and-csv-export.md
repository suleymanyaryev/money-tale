# 11. Backup, restore and CSV export

**Goal:** the data is safe enough to stop using MoneyLover. **Daily use starts when this milestone is done.**

## Stories

- I can download all my data as one file.
- I can restore a backup file, after seeing what is in it.
- The app reminds me when my last backup is old and something has changed.
- The app offers a backup when I leave the entering place after adding or changing rows.
- I can export the transactions I searched for as a CSV file.
- I can restore a laptop backup on the phone to look at my data there.
- I use the app from its hosted address, installed on the laptop.

## Rules

[Backup, restore and CSV export](../planning/feature-scope.md#backup-restore-and-csv-export), [Phone](../planning/feature-scope.md#phone), [Settings](../planning/feature-scope.md#settings).

## Not included

- Receipt photos in or beside the backup (later versions)
- Automatic backup to a folder and a password on the file (later versions)
- Sync. The phone's copy is one-way and goes stale

## Done when

- [x] A backup holds every table released so far and the data settings, and no device setting
- [x] Restoring a backup into an empty app gives the same wallets, balances, debts and transactions
- [x] Restore shows the summary first, downloads a safety copy of the current data, and then replaces everything
- [x] A damaged file, or a file that is not a Money Tale backup, is refused whole and changes nothing
- [x] A file from a newer app version is refused with "update the app first"
- [x] The reminder shows only when something changed since the last backup and it is older than the set number of days
- [x] The CSV has one row per transaction with names instead of ids
- [ ] The app is deployed to static hosting at its permanent address, installs from there, and updates from there. Data belongs to the address, so it is chosen before the first real entry
- [ ] The evening with 4 long receipts is entered by hand in the hosted app and timed

## Tables released

None.

Device settings added: backup reminder days, the time of the last backup, and "changed since the last backup".
