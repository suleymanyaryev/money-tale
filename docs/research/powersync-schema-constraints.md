# PowerSync client schema constraints

Research for `.scratch/version-1-plan/issues/02-powersync-schema-constraints.md`. Read on 2026-12-19.

Question: what does PowerSync allow and forbid in a client schema, so that tables released now as local-only can later be synced without losing data?

This note reports facts and what they mean for design. It designs no tables.

## How each statement was checked

- **[src]** Read in the installed SDK source: `@powersync/common` 2.5.1 (`node_modules/@powersync/common/src`), used by `@powersync/web` 2.7.2 and `@powersync/kysely-driver` 2.0.3.
- **[core]** Read in the `powersync-sqlite-core` Rust source on GitHub, branch `main`. This is the extension that creates the SQLite tables, views and triggers. I did not confirm that `main` matches the build bundled with the installed SDK (`@journeyapps/wa-sqlite` 2.0.11 has a `powersync-version` file that says `v0.5.5`). Treat trigger-level details as likely, not certain.
- **[docs]** Stated in the official docs at docs.powersync.com.
- **[inferred]** My conclusion from the above. Not stated by a source.
- **Not run:** nothing here was tested against a real PowerSync database. The repo's `src/db/test-db.ts` is an approximation with typed columns, so it cannot confirm the JSON behaviour below.

## Facts most likely to change a schema decision

1. **A local-only table can never become a synced table in place.** Dropping `localOnly`, renaming the table key, or removing the table deletes the table and its rows, with no recovery. [docs] [core] The only path is a second, synced table plus a copy.
2. **The plain table names are needed later.** The synced table's name in the schema must match the table name the sync config outputs. The docs pattern names the pair `local_lists` and `lists`, and swaps `viewName` between them. [docs] The current `local_` prefix with a plain view name fits this exactly.
3. **No constraints exist on the default table type.** No foreign keys, no unique constraints, no `NOT NULL`, no defaults, no check constraints. Every column is nullable. The only enforced rule is a unique, non-null `id`. [src] [core] [docs] Integrity has to live in app code.
4. **Three column types only: `text`, `integer`, `real`.** No blob, boolean, date or JSON type. [src]
5. **`id` is always a text column that PowerSync adds.** Declaring a column called `id` throws. The id cannot be updated. Composite primary keys are not supported. [src] [core] [docs]
6. **After a column is removed from the schema, its stored values survive only in rows that are never updated again.** An update rewrites the whole row from the columns declared at that time. [core] So a column rename needs an explicit copy while both columns are declared.
7. **A synced table needs an owner column on the server side, not on the device today.** The docs add `owner_id` during the copy. [docs]
8. **Deletes are real deletes and "deletes always win" is the recommended backend rule.** Soft deletes are not required by PowerSync. [docs]
9. **Conflict handling is whatever the backend write endpoint does.** The default result is last write wins per column, because an update uploads only the changed columns. [docs]
10. **Receipt photos must not be stored in table rows.** PowerSync's pattern is a small metadata row plus a file store. The JavaScript attachment helper is alpha. [docs] [src]

## What a client schema can express

### Table types

| Type | Storage | Who creates and migrates it | Status |
| - | - | - | - |
| Managed view (default) | `ps_data__<name>` or `ps_data_local__<name>`, with `id` and one JSON `data` column; the app queries a view | PowerSync | Stable |
| Managed table (`direct: true`) | A real SQLite table with one column per schema column | PowerSync | Beta |
| Raw table | A table the app creates itself | The app | Documented, no status label found |

Sources: [docs] client architecture, performance optimization, raw tables. [src] `Table.ts`, `RawTable.ts`.

All tables in `src/db/schema.ts` are managed views today.

### Columns

- Types: `column.text`, `column.integer`, `column.real`. Nothing else. [src] `Column.ts`
- A column has only a name and a type. There is no option for `NOT NULL`, a default, uniqueness or a reference. [src] `Column.ts`
- The view reads each column as `CAST(json_extract(data, '$.<name>') AS <type>)`. [core] `views.rs` [docs] So the declared type is a cast applied on read, not a rule checked on write.
- Limit: 1,999 columns per table, not counting `id`. [src] [docs]
- Table, view, column and index names may not contain `"`, `'`, `%`, `,`, `.`, `#`, whitespace, `[` or `]`. [src] `Table.ts`

Consequences:

- Money as whole minor units fits `integer`, a 64-bit signed integer. [docs] types page
- Booleans are `integer` 0 or 1. Dates and timestamps are `text` or `integer`; Postgres `timestamptz` syncs as text in the form `YYYY-MM-DD hh:mm:ss.sssZ`. [docs] types page
- A required field or a default value must be enforced by the code that writes the row. [inferred]

### Ids

- PowerSync adds `id` to every table. Declaring it yourself throws "custom id columns are not supported". [src] `Table.ts`
- The storage table is created as `id TEXT PRIMARY KEY NOT NULL`, so a duplicate id fails. [core] `table_info.rs`
- The id of a row cannot be changed: the update trigger raises "Cannot update id". [core]
- For synced tables, an insert fails if the id is null or not text. On `main` this check is skipped for local-only tables. [core] `views.rs`
- The docs say to use a UUID for `id` when the client creates rows on Postgres, MySQL or SQL Server, and offer a `uuid()` helper that returns UUID v4. [docs] client id page
- PowerSync does not check that ids are unique across synced data. If two synced rows share an id, only one stays on the client. [docs]
- Composite primary keys are not supported. For a join table, the sync query can build an id by concatenating the two keys. [docs]
- Sequential server ids need a mapping layer, including for every foreign key. [docs]

On UUIDv7: I found no statement about UUID versions. The docs only require a unique text id and recommend a UUID. A UUIDv7 is a valid UUID, so it fits a Postgres `uuid` column. [inferred] Not stated by PowerSync.

Consequences:

- UUIDv7 ids created on the device need no change for sync. [inferred]
- A join table needs its own id today. Giving each join row its own UUID, or a stable id built from the two keys, both work; the first keeps the copy to a synced table trivial. [inferred]
- Because ids are kept by the copy, references between tables stay valid after the move. [docs] the copy statement selects `id`

### Foreign keys, unique constraints, defaults

- Managed views and managed tables: none of these exist. The docs say foreign key constraints and cascading deletes "are not available" because the tables are views. [docs] cascading delete page
- The documented way to cascade is to delete children and parent in one write transaction. [docs]
- Only raw tables support `FOREIGN KEY`, `ON DELETE CASCADE`, generated columns, expression indexes and custom triggers. Foreign keys there must be `DEFERRABLE INITIALLY DEFERRED`, because sync applies rows in no fixed order. [docs] raw tables page
- Raw tables are created and migrated by the app, need triggers to capture writes, and need care on every later schema change. [docs]
- An upsert on a view fails (noted in `src/db/test-db.ts`; not re-checked here).

Consequence: uniqueness rules such as "one wallet name" or "one category name per parent" cannot be declared. They must be checked in `src/db` code, and after sync they can still be broken by two devices, unless the backend rejects the write. [inferred]

### Indexes

- A table takes named indexes over one or more plain columns, each ascending or descending (`'-name'`). [src] `Table.ts`, `IndexedColumn.ts`
- There is no unique option. The core emits plain `CREATE INDEX`. [src] `Index.ts` [core] `management.rs`
- On a managed view the index is on the JSON extract expression, cast to the column type. [core]
- Indexes can be added and removed freely; the core recreates them on schema change. [core] `update_indexes`
- Indexes work on local-only tables: the docs demo declares one on a local-only table. [docs] optional-sync demo
- Expression indexes and partial indexes need raw tables. [docs]

### Views

- PowerSync creates one view per table. `viewName` sets its name; the default is the table key. [src]
- `viewName` cannot be combined with `direct: true`. The docs say to keep tables that use the local-to-synced `viewName` swap as managed views. [src] [docs]
- The schema has no way to declare an app-defined view (a saved join or aggregate). I found nothing in the docs about creating one with plain SQL, or whether it survives schema updates. **Unverified.**

### Table options that are not available on local-only tables

`trackMetadata` and `trackPrevious` throw on a local-only table. [src] `Table.ts` They only make sense with an upload queue, so they can be chosen when the synced table is defined. [inferred]

## What happens on a schema change

For managed views, the stored JSON does not change when the schema changes; PowerSync only recreates views and indexes. The docs call these changes "near-instant" and say "no migrations are required". [docs]

| Change | Result | Check |
| - | - | - |
| Add a table | Safe. | [docs] |
| Add a column | Safe. Existing rows read `NULL`. | [docs] [core] |
| Add or remove an index | Safe. | [core] |
| Change a `viewName` | Safe. Data is keyed by the table name, not the view name. This is the documented swap. | [docs] [core] |
| Remove a column | The view stops showing it. The value stays in the row's JSON until that row is next updated; the update trigger then rewrites `data` from the declared columns only, which drops it. | [docs] for the first part, [core] `views.rs` for the second |
| Rename a column | Same as remove plus add. The new column reads `NULL`. Old values are not carried over. | [inferred] from the two rows above |
| Change a column type | Only the cast changes. Stored values are untouched, and a value that does not cast cleanly reads as SQLite's cast result (for example text that is not a number reads as 0). | [core] for the cast; the example is standard SQLite behaviour |
| Rename a local-only table (change its key) | The old table is dropped with its data. A new empty table is created. | [docs] [core] |
| Remove a local-only table | Dropped with its data. | [docs] [core] |
| Drop `localOnly` on a table | The local-only storage table is dropped with its data and an empty synced table is created. | [docs] [core] |
| Remove or rename a *synced* table | Its rows move to `ps_untyped` and come back if the table is declared again. Synced data can also be downloaded again. | [docs] [core] |
| Local-only managed view to local-only managed table (`direct: true`) | Rows are copied. No data loss. But `viewName` must be removed, so the view name and table key must already be equal. | [core] `management.rs`, case 1 |

The core source is explicit about the asymmetry: when a table is dropped, `move_into_ps_untyped` returns early for a local-only table, so its rows are not kept anywhere. [core] `inspection.rs`

The warning in the docs, in full: "If you change an existing table from local-only to synced, or remove or rename a local-only table in your schema, the client SDK deletes that table and its data when the app applies the new schema. This data cannot be recovered." [docs]

Consequences:

- The comment in `src/db/schema.ts` is correct on all three points it makes.
- A column rename on a local-only table needs a migration that copies values while both columns are declared. Dropping the old column from the schema can come in the same or a later release. [inferred]
- A column type change is safest as a new column plus a copy, which is also what the docs advise for synced columns. [docs] deploying schema changes
- Because the `local_` tables use `viewName`, they cannot become managed tables (`direct`) without first being renamed, and a rename deletes data. If faster aggregate queries are ever needed on a local-only table, the route is a new table and a copy. [inferred]

## The path from local-only to synced

Source for this section: [docs] local-only usage page and the `react-supabase-todolist-optional-sync` demo.

1. Declare two tables per entity: the local-only one and a synced one. In the docs they are `local_lists` (local-only) and `lists` (synced).
2. Before sign-in, the local-only table has the view name the app queries (`lists`); the synced table has an unused view name such as `inactive_synced_lists`.
3. At sign-in, call `updateSchema()` with the view names swapped.
4. In one write transaction, copy and clear:

   ```sql
   INSERT INTO lists(id, created_at, name, owner_id)
     SELECT id, created_at, name, ? FROM inactive_local_lists;
   DELETE FROM inactive_local_lists;
   ```

5. The inserts land in the upload queue and are uploaded by `uploadData()`.

The local-only table stays declared forever, under its inactive view name.

The alternative in the docs is to use synced tables from the start and clear `ps_crud` periodically. Each locally written row then also costs one entry in `ps_updated_rows`, which must not be deleted. The docs recommend local-only tables when that overhead matters. [docs]

### What this requires of tables designed today

| Topic | Requirement | Check |
| - | - | - |
| Table and view names | Keep `local_<name>` as the key and `<name>` as the view. Keep `<name>` free as the future synced table key, because it has to match the table name the sync config outputs. | [docs] [src] `ResolvedTableOptions.name`: "The synced table name, matching sync rules" |
| Same columns | The copy is simplest when the synced table has the same columns. Types should be ones the server database can hold. | [inferred] |
| Id | Text id generated on the device, kept by the copy. | [docs] |
| Owner column | Not needed on the device now. The docs set `owner_id` during the copy, and the sync query filters with `WHERE owner_id = auth.user_id()`. It can exist on the server only if the app never reads it. | [docs] local-only page, sync streams queries page |
| Child rows | A sync query can reach child rows through joins or subqueries to the owning row. Joins are `INNER JOIN` only, select from one table, and use plain equality. Putting the owner on child tables is optional, and the docs note it can still be the better choice at scale. | [docs] sync streams queries and examples pages |
| Timestamps | Not required by PowerSync. A `modified_at` set by the server is one documented way to detect stale writes; the docs warn about clock drift when client time is used. | [docs] custom conflict resolution |
| Soft deletes | Not required. A local delete uploads a `DELETE` with the row id, and a server delete removes the row on every client. | [docs] write path concepts, cascading delete page |
| Order of the copy | No foreign keys exist on the device, so the order does not matter locally. It matters on the server: the upload queue is ordered and one failing write blocks everything behind it. Parents should be copied before children. | [docs] for the queue; the ordering advice is [inferred] |

### Conflict behaviour after sync

- The upload queue records `PUT` (insert, all non-null columns), `PATCH` (update, changed columns only) and `DELETE` (id only). Operations from one local transaction stay grouped. [docs]
- The backend applies them. PowerSync does not resolve conflicts and does not authorize writes. [docs]
- With a simple backend the result is last write wins per column. The recommended rule is that deletes always win. [docs]
- Writes must be safe to repeat, since a retry resends the whole batch. [docs]
- A rejected write is rolled back on the device once the queue is empty and the client has synced. [docs]
- For values that must add up rather than overwrite (the docs use inventory counts), the documented answer is to upload changes, not totals. [docs] custom conflict resolution, strategy 7

Consequences for a money app:

- A stored running balance on a wallet row would be overwritten, not merged, when two devices change it. Balances derived from transaction rows do not have this problem. [inferred]
- Two devices editing different columns of one transaction both keep their change; editing the same column, the later upload wins. [docs]
- A row with a JSON column is one column for conflict purposes: the whole JSON value is replaced. [docs] JSON page: "replace the entire column value"

## Limits that affect design

### JSON columns

- There is no JSON column type. JSON is stored in a `text` column and read on the device with SQLite JSON functions. [docs] [src]
- Server JSON, JSONB and arrays sync as JSON text. [docs] types page
- An update to a JSON column uploads the whole new value. [docs]
- No constraint or index can be declared on a value inside it without raw tables. [inferred] from the index rules

### Many-to-many join tables

- Supported as ordinary tables. Each needs a single text `id`; composite keys are not supported. [docs]
- Sync Streams support `INNER JOIN` and subqueries, so a join table needs no denormalising for sync. The older Sync Rules did not support joins and are now deprecated. [docs]
- A unique pair (for example one tag once per transaction) cannot be enforced on the device. [inferred]

### Row counts and sizes

- "Good performance expected up to 1 million rows per client"; up to 10 million may work with testing. [docs] performance and limits
- Maximum synced row size: 15 MB. [docs]
- No limit on the number of tables; hundreds may slow startup and sync. [docs]
- Synced buckets per user: 1,000 by default. [docs]
- Managed views decode JSON for every row a query reads. Queries that filter, sort or aggregate over many rows are the slow case; lookups by `id` or through an index gain little from other table types. In PowerSync's own test on 1 million rows, an unindexed filter, sort or aggregate was about 6 times faster on a managed table. [docs] performance optimization
- After sync, most rows are stored twice on the device: once in the data table and once in `ps_oplog`. [docs] client architecture

Consequence: sums over all transactions are the query shape that JSON storage is worst at. Indexes on the columns used to filter and join are the tool available on the current table type. [docs] for the mechanism, [inferred] for the application

### Attachments (receipt photos)

- The docs advise against storing files in rows as base64 or blobs. The client has no blob column type in any case. [docs] [src]
- The documented pattern: a row holds an attachment id; the file lives in a file store (S3, Supabase Storage, R2); a local-only `attachments` table on each device tracks upload and download state. [docs]
- The JavaScript helper (`AttachmentTable`, `AttachmentQueue`, `IndexDBFileSystemStorageAdapter`) ships inside `@powersync/web` and is marked alpha in the installed source: "Do not rely on this package for production use." [src] `attachments/README.md`
- On the web the local file store is IndexedDB. The remote adapter receives each file as one in-memory buffer. [docs] [src]
- Files are treated as immutable and are identified by a UUID. [docs]
- The queue finds the files it needs by watching a query on the app's own tables, such as `SELECT photo_id FROM users WHERE photo_id IS NOT NULL`. [docs]
- `AttachmentTable` is always local-only and defaults its view name to `attachments`. [src] `attachments/Schema.ts`

Consequences:

- A receipt photo is a reference by id from a normal row, never a column holding the image. [docs]
- Before sync exists there is no remote store, so the helper's upload half has nothing to talk to. Whether the helper is usable in a local-only app (local storage only) is **unverified**.
- A changed photo is a new attachment id, not an edit of the old file. [inferred] from immutability

## Not verified

- Whether the core `main` source matches the build bundled with `@powersync/web` 2.7.2.
- Any behaviour at runtime. All of the above comes from reading source and docs.
- Whether an app-defined SQL view survives PowerSync schema updates.
- Whether the attachment helper works without a remote store.
- Any explicit PowerSync statement on UUIDv7.
- That an upsert fails on a PowerSync view; this comes from a comment in `src/db/test-db.ts`.

## Sources

Official docs (docs.powersync.com):

- [Local-Only Usage](https://docs.powersync.com/client-sdks/advanced/local-only-usage)
- [Client Architecture](https://docs.powersync.com/architecture/client-architecture)
- [Client ID](https://docs.powersync.com/sync/advanced/client-id)
- [Types](https://docs.powersync.com/sync/types)
- [SQLite Performance Optimizations](https://docs.powersync.com/client-sdks/advanced/performance-optimization) (managed views, managed tables)
- [Raw SQLite Tables](https://docs.powersync.com/client-sdks/advanced/raw-tables)
- [Cascading Delete](https://docs.powersync.com/client-sdks/cascading-delete)
- [Write Path Concepts](https://docs.powersync.com/handling-writes/write-path/concepts)
- [Handling Update Conflicts](https://docs.powersync.com/handling-writes/handling-update-conflicts)
- [Custom Conflict Resolution](https://docs.powersync.com/handling-writes/custom-conflict-resolution)
- [Deploying Schema Changes](https://docs.powersync.com/maintenance-ops/deploying-schema-changes)
- [Sync Streams: Writing Queries](https://docs.powersync.com/sync/streams/queries)
- [Sync Streams: Examples](https://docs.powersync.com/sync/streams/examples)
- [Many-to-Many in Sync Rules](https://docs.powersync.com/sync/rules/many-to-many-join-tables) (deprecated approach)
- [JSON, Arrays and Custom Types](https://docs.powersync.com/client-sdks/advanced/custom-types-arrays-and-json)
- [Attachments / Files](https://docs.powersync.com/client-sdks/advanced/attachments)
- [Performance and Limits](https://docs.powersync.com/resources/performance-and-limits)
- [Feature Status](https://docs.powersync.com/resources/feature-status)

Source code:

- Installed SDK: `node_modules/@powersync/common/src/db/schema/` (`Column.ts`, `Table.ts`, `Index.ts`, `IndexedColumn.ts`, `Schema.ts`, `RawTable.ts`) and `node_modules/@powersync/common/src/attachments/` (`README.md`, `Schema.ts`)
- [powersync-sqlite-core `management.rs`](https://github.com/powersync-ja/powersync-sqlite-core/blob/main/crates/core/src/schema/management.rs) (schema changes, local-only versus synced)
- [powersync-sqlite-core `inspection.rs`](https://github.com/powersync-ja/powersync-sqlite-core/blob/main/crates/core/src/schema/inspection.rs) (`move_into_ps_untyped`, `drop`)
- [powersync-sqlite-core `views.rs`](https://github.com/powersync-ja/powersync-sqlite-core/blob/main/crates/core/src/views.rs) (view and trigger SQL)
- [powersync-sqlite-core `table_info.rs`](https://github.com/powersync-ja/powersync-sqlite-core/blob/main/crates/core/src/schema/table_info.rs) (`CREATE TABLE` statement)
- [Optional-sync demo schema](https://github.com/powersync-ja/powersync-js/blob/main/demos/react-supabase-todolist-optional-sync/src/library/powersync/AppSchema.ts)
