# 6. Backup and restore

**Goal:** no browser problem can cost you your data. Daily use starts after this.

## Scope

- Export everything to one file, with a version number inside
- Restore from a file, with a summary of its contents before anything is replaced
- An automatic safety copy before each restore
- A reminder when the last backup is older than a week, adjustable
- CSV export of transactions for use in spreadsheets

## Not included

- Cloud backup or sync
- CSV import (milestone 12)
- Encrypting the file

## Done when

- [ ] Export, clear the browser and restore: every balance and transaction matches
- [ ] A damaged or unrelated file is refused and changes nothing
- [ ] A backup made by an older version of the app still restores
- [ ] It works in Chrome and Safari, on desktop and phone
