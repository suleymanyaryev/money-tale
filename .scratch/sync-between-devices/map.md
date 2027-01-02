# Map: sync between devices

Label: wayfinder:map

Sync keeps one person's devices the same: what you enter in the web app shows up in the desktop app, and the other way round. This map finds the way from the brainstorm of 2027-01-02 to specs that can be built. It decides things. It builds nothing but throwaway prototypes.

## Destination

One sync document in `docs/` (the change format, the merge rules, the relay's API, the join flow) and three specs in `.scratch/` with nothing left to decide: the sync core in TypeScript, the Rust **Relay**, and the Sync section of Settings. The first version syncs the web app and the desktop app through the relay.

When the destination is reached: GitHub issue #38 is rewritten once, and the "Out of scope" list below goes into the "later" table of `docs/planning/feature-scope.md`.

## Notes

- **Pictures:** `architecture-overview.md` beside this file, also at https://claude.ai/artifact/D1qBJuGnXaNrKjj4V3V7Hs.
- **Starting point for the merge:** `spec.md` beside this file (a version per row from a hybrid clock, our own triggers, last write wins per row) and the conflict table in GitHub issue #38. The transport in both is outdated.
- **Words:** agreed on 2027-01-02. "Join", never "pair". Each goes into `GLOSSARY.md` when the ticket that pins its meaning is resolved.
  - **Sync**: keeping one person's devices the same. Never used for backup or import.
  - **Relay**: the server that holds encrypted changes. Not "server", "mailbox" or "signaling server".
  - **Sync group**: the devices that share one set of data. Not "pair" or "paired devices", since there can be three.
  - **Join code**: the text or QR a new device uses to enter a sync group. Not "pairing code".
  - **Sync key**: the secret inside the join code that encrypts everything. Not the profile's password.
  - **Relay secret**: what the relay asks for before it lets anyone make a sync group. Not "invite secret".
  - **Snapshot**: the full encrypted copy on the relay that a joining device starts from. Not a **Backup**: you never see it as a file.
  - **Change**: one recorded edit that travels to other devices.
- **Why sync at all, and why now:** the goals are the app on several devices and learning Rust and sync design by building them. Daily use of version 1 had not fully started on 2027-01-02; the user chose to build sync anyway. `docs/planning/platform-roadmap.md` still says a capture-only phone comes first and nothing starts before daily use, so it needs an update by the user.
- **Two problems, kept apart:** not losing data is backup, and the same data on every device is sync. This map is about sync.
- **Who writes what:** Claude writes the TypeScript and the Rust. The user wants the Rust explained as it is written, to learn the concepts.
- **Grilling tickets** follow the rule in `AGENTS.md`: each ends with every acceptance criterion walked as one concrete scenario, and settles a transaction dated after today, an archived row, Back and phone width where a screen is involved.
- **Prototypes** are built and run in a subagent; the main session keeps the decisions. UI choices are shown as options to pick from.
- **Lean defaults:** the user accepts defaults in one line, so recommend the smallest thing that works.
- Skills: `grilling` and `domain-modeling` for grilling tickets, `research` for research tickets, `prototype` for prototype tickets. `CODING_STANDARDS.md` before anything about tabs, storage, saving or closing.

### Settled before the map (brainstorm of 2027-01-02)

These need no ticket. A ticket may still sharpen one.

- PowerSync stays the local database only. Its sync service, Firestore, Supabase and a server that reads the data are out (reasons under "Considered and dropped").
- One sync core on every device: it records changes, encrypts them and merges what comes in. TypeScript now; a Swift copy later follows the sync document. Rust is only on the relay.
- Transports sit under the sync core and can be swapped. They carry only encrypted files. The relay is the first and, in this version, the only one.
- The relay is a Rust server on a rented VPS, behind nginx with HTTPS and a domain (the web app is served over HTTPS, so a browser blocks a plain `http` relay, except `localhost`). It listens on a local port, and the origins it allows (the web app's and the desktop app's) are in its config. It stores encrypted changes and a snapshot, and can't read or merge them.
- No address of a relay is built into the app. With no relay set, or the relay down, the app works like before; sync off is the normal state.
- HTTP only, no WebSocket. The app asks the relay on open, on focus, after each save and every 30 seconds while visible, never while hidden. Long polling can come later on the same request, as a change on the relay only.
- Requests are not signed: HTTPS and the relay secret in a header are enough.
- The relay numbers every change as it arrives. A device asks for "everything after my number". Getting the same change twice must do no harm.
- Encryption is AES-GCM with the sync key. The sync group's id is bound into the check. Binding the change's number was settled too, but the research found the relay's number can't be bound (it comes after the upload); "What a change and a snapshot are" decides what is bound instead.
- The relay address and the relay secret are device settings, so each profile has its own relay and sync group. They are typed on the first device, with a Test button (reachable, right version, secret accepted) and a live status (last synced, relay unreachable, changes waiting).
- A later device joins with one join code, as text and as a QR, holding the relay address, the relay secret, the sync group's id and the sync key. On a phone the QR opens the web app with the code after `#`.
- Joining replaces the data on the joining device, after a safety copy. Then the changes after the snapshot are applied.
- Settings can show the join code again at any time inside the open profile. The copy on the relay is useless without the sync key, so this is also how the user keeps the key somewhere safe.
- The join code is as secret as the data. It is shown only when asked for, and never travels in a part of a link that a server sees.
- A device makes the snapshot, never the relay. It is made when sync starts, when a device joins, when more than about 5,000 changes have come since the last one, and after a restore. No timer. The relay keeps the newest, and the one before it until the new upload is complete.
- Every change file is kept in the first version (a snapshot is a few MB and a year of changes about 5 MB), so every device can always catch up from its own number.
- A device can stop syncing: it keeps its data and forgets the join details.
- Only the user uses the relay. No accounts: a sync group is a random id, and one relay secret in the relay's config keeps strangers out.
- The relay's code lives in `relay/` in this repository.
- Web and desktop sync first. There is no capture-only phone step; the phone uses the web app until the Swift app exists.
- Drives are backup only: the desktop app's automatic backup folder is pointed at a folder that iCloud Drive or Dropbox carries.

### Considered and dropped

Not for a later version: these were weighed and left.

- **PowerSync's sync service:** client and server only, no device to device. It needs Postgres or MongoDB plus a second database, and the server reads everything, which clashes with a profile's password. Its Rust crate is a client and pre-alpha. Our tables are all `localOnly`, and dropping that flag makes PowerSync delete data.
- **A central server that stores plain data:** the user would run a database with their money data in it.
- **Firestore or Supabase:** the same, on someone else's server, and with no Rust to learn from.
- **Sync directly between devices only:** both devices must be open together, and the user uses them at different times.
- **A capture-only phone as a first step:** web and desktop already both edit everything, so it saves little.
- **One Rust core for the merge on every device:** a hard first Rust project, and it would sit between the app and its database.
- **Iroh:** it replaces the relay the user wants to learn from.
- **Ready-made engines (Evolu, Automerge, Loro, cr-sqlite):** they replace PowerSync or fit tables badly, and take away the part to learn.
- **A drive's API (Google Drive, Dropbox) for backup:** a snapshot is a few MB, and a synced folder does the job with no integration. iCloud Drive has no web API.
- **A short join code that is typed:** it would need extra cryptography to become a key.
- **Caddy in front of the relay:** works as well; the user chose nginx.

## Decisions so far

<!-- one line per closed ticket: gist, then the link -->

- [Encryption in the browser and the desktop window](issues/02-encryption-in-the-browser-and-the-desktop-window.md): AES-GCM from the browser works in Chrome, WebKit and the desktop window, with random nonces and the key as a plain value in the profile's settings; the relay's number can't be bound into the check.
- [The Rust stack for the relay](issues/03-the-rust-stack-for-the-relay.md): axum with SQLite (`rusqlite`) is the recommended stack; body limits, CORS before the secret check and the numbering trap are the facts to design around. The choice is made in "The relay's API and storage".

## Not yet specified

- **How sync meets what is already there:** Undo, the backup reminder and "changed since backup", restore, a big import, several tabs of one profile, a profile with a password, the automatic backup.
- **A failed or half-done sync:** what it shows and how it recovers, also when the relay is gone for good.
- **How sync is tested:** two databases, a relay inside the tests, what needs a real browser.
- **Running the relay:** its config, its own backup, moving it to another address.
- **The phone on the web app:** Safari removes a site's storage after 7 days of use with no visit, key and data together, unless the app is on the Home Screen (ticket 02). What the app says or does about it.
- **The last tickets:** writing the sync document, cutting the three specs, the changes to `docs/planning/data-model.md`, `feature-scope.md` and ADR 0003 that `spec.md` lists under "Clashes with the current docs".

## Out of scope

Each waits for a version after the first. This list goes into `docs/planning/feature-scope.md` when the map is done.

- **Live sync directly between devices (WebRTC):** it adds no ability once the relay exists, only a path where nothing rests on a server. It can only add to the relay, never replace it: with a third, closed device a change still has to go to the relay. It also needs a TURN server or a fallback, doubles the testing, and is a heavy library for Swift. Comes back as its own spec after sync works, with a "direct only" mode if the user wants it.
- **A drive or a synced folder as a transport:** the same encrypted files in iCloud Drive, Dropbox or Syncthing. Comes back if the relay proves a burden to run.
- **The Swift app:** it gets its own sync core, written from the sync document.
- **Removing a lost device from a sync group:** needs a new sync key for the others.
- **Deleting old change files on the relay:** a few MB a year do not need it. It would drop changes that a snapshot covers and that are older than about 90 days. It brings the "device away too long" path with it; the proposed default there: the device keeps its unsent changes aside, takes the snapshot, then applies them on top.
- **A per-group access value derived from the sync key:** needed when someone besides the user is on the relay.
- **Other people using the relay:** accounts, limits, support.
- **Moving a sync group to another relay:** at first you stop sync and start a new group there.
- **Catching a relay that hides changes or serves an old snapshot:** needs each change chained to the one before. The relay is the user's own.
