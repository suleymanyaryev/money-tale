# 07: Joining and leaving a sync group

Type: grilling
Status: open
Blocked by: 02

A device enters a **Sync group** with a **Join code** and can stop syncing later. The flow is drawn in `../architecture-overview.md`, picture 4; this pins its details.

## Question

What exactly is the join code, where does a device keep what it holds, and what do joining, showing the code again and stopping sync do?

## For agents

To settle:

- The join code's exact form and length, as text and as a QR.
- On a phone: what the QR opens, the code after `#`, and what happens when no profile is open or the wrong one is.
- Where the **Sync key** and the join details are kept on a device, also for a profile without a password. The research (ticket 02) recommends a plain value in the profile's `settings` table, and found that a `CryptoKey` in IndexedDB can hang after the desktop app is rebuilt.
- Whether a **Backup** or a **Protected backup** carries the sync key.
- The first device: Start sync, and what it shows while the first snapshot uploads.
- Each stop in the join flow and its message: not a join code, relay unreachable, version too old, refused, the key does not fit.
- The safety copy before the data is replaced, in the web app and the desktop app.
- Showing the join code again, and who may see it.
- Stop sync on this device: what stays, what is forgotten, and joining again later.
- A profile that is deleted or restored while it syncs.
- The words **Join code** and **Sync key** go into `GLOSSARY.md`.
