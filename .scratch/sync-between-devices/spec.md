# Sync between devices

Status: needs-triage

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/38. It holds what the user sees, why, the conflict rules, the acceptance criteria and the open product questions. This file holds the technical direction from the discussion of 2026-12-24. Nothing here has been built or tried yet.

> **Outdated in part (2027-01-02).** The transport changed: devices now sync through a **Relay** that holds encrypted changes, not directly over WebRTC. `map.md` beside this file holds the new direction and its open questions. "Direction", "Exchange" and the relay line under "Rejected" are outdated. "Merge", "Checks after a merge" and the trigger risks still hold as the starting point.

## Direction

- PowerSync stays as the local SQLite layer, and `connect()` is still never called.
- A signaling server passes the WebRTC offer and answer between paired devices. It never gets money data.
- Pairing gives both devices a shared secret that the signaling server never sees. They use it to check each other's offer and answer, so neither a stranger nor the server can take a device's place.
- Rows stay in the `local_` tables.

## Merge: last write wins per row

No CRDT library: Yjs or Automerge would keep a second copy of the data, and cr-sqlite would have to be built into PowerSync's SQLite and expects ordinary tables.

One new local-only table, one entry per data row:

| Column | Purpose |
|---|---|
| `table_name`, `row_id` | Which row |
| `version`, `device_id` | When and where it last changed. `device_id` breaks ties |
| `deleted` | Keeps a deletion so that it can sync. A later version can bring the row back, which undo needs |
| `seq` | This device's running change number |

- `version` is a hybrid logical clock: the current time, but always higher than any version seen. `updated_at` is not enough, because link rows have none and clocks differ.
- Our own SQLite triggers fill the table, so the write code stays as it is. PowerSync's diff triggers are experimental and are disposed of automatically.
- Triggers must stay quiet while remote changes are applied and while migrations run.
- `settings` and `app_meta` are not tracked.

## Exchange

1. Each device says which `seq` of the other it already has. They stop if the database version or the dataset differs.
2. The other sends every row changed since, deletions included. Rows received from a third device get a new `seq`, so they are passed on.
3. The receiver keeps the higher (`version`, `device_id`) and saves the rows and the new `seq` in one transaction.
4. While connected, new changes go out at once.

Repeated or reordered rows do no harm.

## Checks after a merge

The merge makes devices equal, not the data valid. The same transaction must bring back rows that are still in use, remove receipts with no lines, and keep both halves of a transfer from one device. These repairs are ordinary changes with new versions. Bringing a row back needs its last values, so a deletion has to keep them or the peer has to send them.

A restore starts a new dataset id, so other devices must pair again.

## Clashes with the current docs

Update these once the design is accepted:

- `docs/planning/data-model.md`, "Sync": plans synced twin tables with an owner and rows copied across. This design needs neither.
- `docs/planning/feature-scope.md`, "Later versions": "Nothing is merged" would hold only for the first sync.
- ADR 0003 assumes the last write wins per column. Here it wins per row. The table shapes it chose still fit.

## Rejected

- PowerSync's service, or another sync backend: the aim is no sync server.
- An encrypted file on a relay: simpler, and devices need not be open together, but the user chose direct sync.
- WebRTC with QR codes and no signaling: scans in both directions for every connection.
- Comparing with a copy from the last sync: suits live changes and three or more devices less well.

## Risks to try early

- Our triggers on PowerSync's real tables: do they fire on every write, and survive a restart and a schema change?
- A laptop and a phone connecting on real networks. Browsers hide local addresses behind `.local` names, and guest Wi-Fi may block devices from each other.
- Phones suspend a web app in the background, so both apps must be open.
