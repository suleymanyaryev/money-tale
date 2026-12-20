# Backup and restore

Type: grilling
Status: resolved

## Question

What does a backup hold and what does restoring do?

- One file with everything, in which format; are receipt photos included.
- Restore replaces all data or merges; restoring a file made by an older app version.
- Is there a reminder or automatic backup, given that the data lives only in one browser until sync exists?

## Answer

Resolved with the user on 2026-12-20. The user accepted every recommended default.

### What a backup holds

- One file with every table (transactions, receipts, wallets, categories, items, products, people, events, tags, shops, rates) and the settings.
- The scanning API key is never in it. After a restore the user types it again.
- No receipt photos: version 1 backup is data only. Whether photos are kept at all, and how they would be backed up, is decided in "Receipt scanning".
- The format is readable JSON: app name, format version, date made, then one list of rows per table. The file is named like `money-tale-2026-12-20.json`.
- The file is plain, with no password. A password can be added later without changing the data.

### Restore

- Restore replaces everything on the device with the file's contents. There is no merging; that is what sync is for.
- Before anything changes, the app shows a summary of the file (date made, number of transactions, wallets with their balances, date of the last transaction) and asks for confirmation.
- Before replacing, the app downloads a backup of the current data as a normal file (the safety copy). It is skipped only when the app is empty.
- A file from an older app version always restores, upgraded on the way in. A file from a newer app version is refused with "update the app first".
- A file that is not a Money Tale backup, or is damaged, is refused whole and nothing changes. A file is never restored in part.
- Of the settings, restore brings back only those that belong to the data (main currency, own rates). The device's own settings (theme, reminder days) stay as they are.
- There is no separate "delete everything" button.

### Reminder and making a backup

- A quiet reminder with a "Back up now" button shows when there are changes since the last backup and it is older than a set number of days: 7 by default, changeable or off in Settings. No reminder when nothing changed.
- After saving the multi-add grid, the app offers "Back up now" as one extra key press when the last backup is older than a day. It is never forced.
- The date of the last backup is kept per device and is not in the backup. Right after a restore, the restored file counts as the last backup.
- The app only downloads the file to the Downloads folder. Copying it to a cloud drive or another disk is left to the user.
- Restoring a laptop backup on the phone is the supported way to look at the data on the phone until sync exists: a one-way copy that goes stale. Nothing extra is built for it.

### CSV export

- Version 1 exports transactions as CSV for spreadsheets: one row per transaction, names instead of ids. It exports the current search result, so the filters choose what goes in. It cannot be restored from.

### Later versions

- Fully automatic backup to a chosen folder, a password on the file, and photos in the backup.
