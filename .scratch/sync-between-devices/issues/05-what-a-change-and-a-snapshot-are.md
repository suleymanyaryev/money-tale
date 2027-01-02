# 05: What a change and a snapshot are

Type: grilling
Status: open
Blocked by: 01, 02

A **Change** is one recorded edit that travels to the other devices. A **Snapshot** is the full encrypted copy a joining device starts from. This pins what is inside each.

## Question

What does one change hold, what does a snapshot hold, and how is each encrypted and numbered?

## For agents

To settle:

- What a change holds: the whole row or the changed columns, its version and device, a deletion, the database version it was made on.
- One file per change, or a batch per save or per sync. What a big import or "change many at once" sends.
- The local table that records changes and the triggers that fill it (`../spec.md`, "Merge"), and which tables are left out (`settings`, `app_meta`).
- The snapshot: the backup's format reused or its own, and the mark "made up to number N".
- Encryption: the nonce, what is bound in as extra data, a format version for later. The relay's number can't be bound in (ticket 02): the device's id and its own counter, or a hash of its previous change, are the choices.
- Applying the same change twice does no harm.
- The words **Change** and **Snapshot** go into `GLOSSARY.md`.
