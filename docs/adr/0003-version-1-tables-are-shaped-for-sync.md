# Version 1 tables are shaped for sync

Version 1 runs on one device, but a released table can never be renamed, removed or split, and sync between devices comes later. So three parts of the version 1 tables are shaped for sync now, although a simpler form would work on one device.

- The people and tags of a transaction or receipt are link rows, one per pair, not a list in a text column. Sync keeps the last write per column, so a list changed on two devices would keep only one device's version; separate rows keep both.
- Settings are two tables. `settings` holds what belongs to one device (theme, scanning key, reminder days) and never syncs. `data_settings` holds what belongs to the money data (the main currency) and syncs with it.
- The order of transactions within a day comes from the time each was created, not from a position number per day. Two devices adding to the same day would both write the same position.

## Considered Options

- A text column holding a list of people or tags. Rejected: simpler to read and write, but sync replaces it whole.
- One settings table with a mark per row for "device only". Rejected: a table is either synced or not, so the table would have to be split after release.
- Renaming `settings` to `preferences` and using `settings` for the data. Rejected: `settings` is treated as released and already holds the theme, so this needs a migration for a nicer name only.
- A position number per day. Rejected: it clashes across devices. Receipt lines do keep a position, because a receipt is entered on one device in one go.

## Consequences

- A link table needs its own id, and filters by person or tag read rows.
- Every transaction stores a created time and a changed time.
- The backup takes `data_settings` and leaves `settings` on the device.
