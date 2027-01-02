# 02: Encryption in the browser and the desktop window

Type: research
Status: resolved
Blocked by: none

Every change and snapshot is encrypted on the device before it leaves. This finds out what the browsers give us for that, so the tickets on the change format and on joining can decide from facts.

## Question

Can the web app and the desktop app encrypt with AES-GCM from the browser's own Web Crypto, and what are the limits we have to design around?

## For agents

Find, from primary sources:

- Is `crypto.subtle` with AES-GCM and HKDF there in Chrome, Safari and a Tauri 2 window on macOS (a `tauri://` page: is it a secure context)? In a worker too?
- Several devices encrypt with one key. How do they never reuse a nonce: random 96-bit nonces and their safe count, a device id inside the nonce, or a key per device derived with HKDF? What do AES-GCM-SIV or XChaCha20-Poly1305 cost in the browser (no Web Crypto support, so a library)?
- How extra data (the sync group's id, the change's number) is bound in with `additionalData`, when the number is given by the relay only after the upload.
- Where a key can be kept in a browser: a non-extractable `CryptoKey` in IndexedDB against a value in the profile's SQLite `settings` table (encrypted when the profile has a password, see `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`). What survives in the Tauri window (`docs/adr/0007-the-desktop-app-keeps-the-database-in-the-webview.md`)?
- Size limits and speed: encrypting a snapshot of about 10 MB in one call.
- That Apple's CryptoKit reads the same AES-GCM format, for the Swift app later.

Findings: a markdown file on the branch `research/sync-encryption`, linked from this ticket's answer.

## Answer

Resolved on 2027-01-02. The findings are on the branch `research/sync-encryption` (pushed, never merged), in `docs/research/sync-encryption.md`. Read it with `git show origin/research/sync-encryption:docs/research/sync-encryption.md`.

These are facts and a recommendation. The choices are made in tickets 05 and 07.

- **It works where we need it:** AES-GCM and HKDF from `crypto.subtle` ran in Chrome, Playwright's WebKit and a `tauri://localhost` page, in the window and in a worker.
- **The relay's number can't be bound into the check.** The extra data must be known when encrypting, and the relay gives the number after the upload. What can be bound: the sync group's id, the device's id and the device's own counter, or a hash of the device's previous change. This changes a line under "Settled before the map"; ticket 05 decides.
- **Random 12-byte nonces are safe at our size:** the limit is 2^32 encryptions per key, all devices together.
- **A counter in the nonce is risky in a browser:** a restore or a copied profile can set it back.
- **A key per device works** but costs a device id in the clear. AES-GCM-SIV and XChaCha20-Poly1305 need a library on both sides, and CryptoKit has neither.
- **No streaming needed:** 10 MB encrypts in a few milliseconds.
- **A `CryptoKey` in IndexedDB has a catch on macOS:** WebKit ties it to the build that made it. In a test window, storing a key hung after a rebuild. The desktop app is signed ad hoc, so an update would likely hit this.
- **Safari's 7-day wipe** takes the key and the data together, wherever the key is. A Home Screen app is exempt.
- **CryptoKit reads the same bytes:** nonce (12), ciphertext, tag (16).

Recommended by the research: AES-256-GCM, one shared key, a fresh random nonce each time; bind a format version, the group id, the device id and the device's counter; keep the key as a raw value in the profile's `settings` table; encrypt a snapshot in one call.

Open for ticket 07: whether a Backup or a Protected backup carries the sync key.

Not verified: the real built desktop app (a small WebKit window stood in for it), Safari itself, iOS, and whether the 7-day wipe reaches OPFS or a `tauri://` page.
