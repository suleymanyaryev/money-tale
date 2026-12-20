# PowerSync schema constraints

Type: research
Status: resolved

## Question

What does PowerSync allow and forbid in a client schema, so that tables released now as local-only can later be synced without losing data?

- Column types available, how ids work, whether foreign keys, unique constraints, defaults, indexes and views are supported.
- What happens on rename, removal, type change, and on dropping `localOnly`.
- What the recommended path from local-only to synced tables is, and what it requires of the tables designed today (owner column, soft deletes, timestamps, conflict behaviour).
- Limits that affect design: JSON columns, many-to-many tables, row counts, attachments (receipt photos).

Start from `src/db/schema.ts` and https://docs.powersync.com/client-sdks/advanced/local-only-usage

## Answer

Full findings: `docs/research/powersync-schema-constraints.md` on the branch `research/powersync-schema-constraints` (commit 7ac9326, pushed, never merged). Taken from the docs and SDK source, not run against a real database.

- A local-only table can never be synced in place. Sync means a second, synced table per entity and a copy in one transaction. The current `local_<name>` key with a plain view name fits that path; keep the plain names free.
- No foreign keys, unique constraints, `NOT NULL`, defaults or checks. Every column is nullable. Uniqueness and required fields are enforced in `src/db` code.
- Column types are `text`, `integer` and `real` only. JSON is text. No blob: receipt photos live outside rows, referenced by an id (the attachment helper for the web is alpha).
- `id` is added by PowerSync: single text column, never composite, never updated. A join table needs its own id.
- Safe: adding tables, columns and indexes. Unsafe: removing or renaming a table. A removed column keeps its value only until the row is next updated; a rename or type change is a new column plus a copy.
- Indexes: plain columns only, no unique indexes.
- Nothing is needed on the device now for sync: no owner column, no soft deletes, no timestamps. The owner is set during the copy.
- Conflicts default to last write wins per column. A stored running balance would be overwritten, not merged, so balances should be computed from transactions. A JSON column is replaced whole.
- Limits: about 1 million rows per client, 15 MB per row.
- Not verified: UUIDv7 ids (only "unique text id" is required), app-defined views surviving schema updates, the attachment helper with no remote store.
