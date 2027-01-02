# Sync architecture overview

Status: brainstorm picture, not settled detail

This is the sync design from the brainstorm of 2027-01-02, drawn as a set of pictures so you can see how the parts talk. It shows the direction only. The change log format, the relay API and the exact merge rules are still open (see the last section).

The short version: every device keeps its own SQLite and runs the same sync core. A small Rust relay holds encrypted changes like a mailbox. It never sees plain data and never merges.

Dashed lines and "(later)" mark what is not built at the start.

## 1. The whole system

Look at where the sync key lives (only inside devices) and that everything crossing a device's edge is encrypted. Backup is its own path on the right and has nothing to do with the relay.

```mermaid
flowchart TB
  subgraph WEB["Web app in a browser (laptop, and the phone for now)"]
    direction TB
    W_ui["UI<br/>React"]
    W_db[("Local SQLite<br/>PowerSync, local only")]
    W_core["Sync core, TypeScript<br/>change log · encrypt and decrypt · merge"]
    W_relay["Relay transport"]
    W_rtc["WebRTC transport<br/>(later)"]
    W_ui <--> W_db
    W_db <-->|"local changes out,<br/>merged changes in"| W_core
    W_core <--> W_relay
    W_core <-.-> W_rtc
  end

  subgraph DESK["Desktop app (Tauri, wraps the same web app)"]
    direction TB
    D_ui["UI<br/>React"]
    D_db[("Local SQLite<br/>PowerSync, local only")]
    D_core["Sync core, TypeScript<br/>same code as the web app"]
    D_relay["Relay transport"]
    D_rtc["WebRTC transport<br/>(later)"]
    D_folder["Folder transport<br/>(later, maybe)"]
    D_backup["Automatic backup<br/>exists today"]
    D_ui <--> D_db
    D_db <--> D_core
    D_core <--> D_relay
    D_core <-.-> D_rtc
    D_core <-.-> D_folder
    D_db -->|"backup file"| D_backup
  end

  subgraph IOS["Swift iOS app (later)"]
    I_all["Own SQLite and its own sync core,<br/>written from a document"]
  end

  subgraph VPS["Rented VPS: Rust relay, one binary"]
    direction TB
    R_box[("Mailbox<br/>encrypted changes and<br/>an encrypted snapshot,<br/>in SQLite or plain files")]
    R_sig["Signaling for WebRTC<br/>(later)"]
  end

  P2P(["Direct link between two open devices<br/>(later)"])
  F_sync["A folder the user picks, carried by<br/>iCloud Drive, Dropbox or Syncthing"]

  W_relay <-->|"HTTPS only: post encrypted change files,<br/>ask for new ones every 30 seconds"| R_box
  D_relay <-->|"the same"| R_box
  I_all <-.->|"same relay"| R_box

  W_rtc <-.->|"encrypted change files"| P2P
  D_rtc <-.->|"encrypted change files"| P2P
  P2P -.-|"set up through"| R_sig

  D_folder -.->|"same encrypted files"| F_sync
  D_backup -->|"backup, not sync, no API"| F_sync

  classDef later stroke-dasharray: 5 5
  class W_rtc,D_rtc,D_folder,I_all,R_sig,P2P,IOS later
```

## 2. One device is closed (the mailbox case)

A does not wait for B. The relay just keeps the encrypted file until B shows up.

```mermaid
sequenceDiagram
  autonumber
  actor U as You
  participant A as Device A<br/>app and local SQLite
  participant CA as Sync core on A
  participant R as Rust relay<br/>mailbox
  participant CB as Sync core on B
  participant B as Device B<br/>app and local SQLite

  Note over B: closed
  U->>A: add a transaction
  A->>CA: row changed
  CA->>CA: write it to the change log
  CA->>CA: encrypt with the sync key
  CA->>R: post encrypted change file
  R->>R: store it for the group
  R-->>CA: stored
  Note over A,R: A is done. It works the same with no network,<br/>the change just waits in A's change log.

  Note over B: hours later, B opens
  B->>CB: start sync
  CB->>R: anything new since my last visit?
  R-->>CB: encrypted change files
  CB->>CB: decrypt with the sync key
  CB->>CB: merge by the fixed rules
  CB->>B: write merged rows to SQLite
  B-->>U: the transaction shows on B
  CB->>R: got them, up to here
```

## 3. Both devices are open

The relay speaks plain HTTP only, so nothing is pushed. Each app asks the relay when it opens, when it gets focus, after each save, and every 30 seconds while it is visible. The direct WebRTC path comes later, maybe, and is only a faster road for the same encrypted files.

```mermaid
sequenceDiagram
  autonumber
  participant CA as Sync core on A
  participant R as Rust relay
  participant CB as Sync core on B

  Note over CA,CB: both apps are open and visible

  rect rgba(128, 128, 128, 0.12)
    Note over CA,CB: Built first: through the relay, HTTP only
    CA->>R: post encrypted change file (right after the save)
    R-->>CA: stored as number N
    loop every 30 seconds, and on open and on focus
      CB->>R: anything after my number?
      R-->>CB: encrypted change file N
    end
    CB->>CB: decrypt, merge, write to SQLite
    Note over CB: B remembers N as its new number
  end

  opt Later, maybe: direct path over WebRTC
    Note over CA,CB: the relay only helps them find each other
    CA->>R: signaling, my offer
    R-->>CB: offer from A
    CB->>R: signaling, my answer
    R-->>CA: answer from B
    CA-->>CB: direct connection is up
    CA->>CB: encrypted change file, device to device
    CB->>CB: decrypt, merge, write to SQLite
    Note over CA,R: A still posts a copy to the mailbox,<br/>for devices that are closed
  end
```

## 4. Pairing a second device

The first device is set up by hand: relay address and invite secret, then a test. Every later device gets one join code, which holds all four things it needs. You paste it or scan it. The relay never sees the sync key inside it.

```mermaid
sequenceDiagram
  autonumber
  actor U as You
  participant A as First device<br/>has the data
  participant R as Rust relay
  participant B as Second device<br/>joining

  U->>A: Settings, Sync: type the relay address and the invite secret
  U->>A: Test
  A->>R: are you a relay, is my secret right?
  R-->>A: yes, version 1
  U->>A: Start sync
  A->>A: make a group id and a sync key
  A->>R: make the group, post the encrypted snapshot
  U->>A: Add a device
  A-->>U: show the join code, as text and as a QR
  Note over A,U: the join code holds the relay address, the invite secret,<br/>the group id and the sync key

  U->>B: paste the join code, or scan the QR
  B->>R: the same test, by itself
  R-->>B: yes, and the group exists
  B-->>U: "This replaces the data on this device"
  U->>B: Join
  B->>B: save a safety backup of its own data
  B->>R: get the snapshot
  R-->>B: encrypted snapshot, made up to number N
  B->>B: decrypt with the sync key from the code
  B->>B: replace its money data with the group's
  Note over B: device settings stay as they were.<br/>The join details are kept in the device settings.
  B->>R: anything after N?
  R-->>B: the changes since the snapshot
  Note over A,B: from here on both devices merge, as in pictures 2 and 3
```

What the joining device does with a code, and where it stops. Until the very last step nothing on the device has changed, so every "no" leaves it as it was.

```mermaid
flowchart TD
  IN(["Paste the join code or scan the QR"]) --> F{"Is it a join code?"}
  F -- no --> E1["'This is not a join code'"]
  F -- yes --> T{"Does the relay answer<br/>and speak a version the app knows?"}
  T -- no --> E2["'Cannot reach the relay'<br/>or 'Update the app first'"]
  T -- yes --> S{"Secret accepted<br/>and the group exists?"}
  S -- no --> E3["'The relay refused this code'"]
  S -- yes --> D{"Does this profile hold data?"}
  D -- yes --> C{"'This replaces the data<br/>on this device.' Join?"}
  C -- cancel --> STOP(["Nothing changed"])
  C -- join --> BK["Save a safety backup"]
  D -- no --> DL
  BK --> DL["Download the snapshot"]
  DL --> K{"Does the sync key open it?"}
  K -- no --> E4["'This code does not fit the group'"]
  K -- yes --> RP["Replace the money data,<br/>keep the join details in the device settings"]
  RP --> TAIL["Fetch the changes after the snapshot, merge"]
  TAIL --> OK(["Syncing"])
  E1 --> STOP
  E2 --> STOP
  E3 --> STOP
  E4 --> STOP
```

## 5. What the relay can and cannot see

Plain rows and the key stay on the left and the right. In the middle there are only blobs.

```mermaid
flowchart LR
  subgraph DA["Device A (trusted)"]
    direction TB
    A_rows["Plain rows<br/>transactions, wallets, people,<br/>tags, data_settings"]
    A_key["Sync key"]
    A_set["settings table<br/>never leaves the device"]
    A_enc["Encrypt"]
    A_rows --> A_enc
    A_key --> A_enc
  end

  subgraph RL["Rust relay (not trusted with data)"]
    direction TB
    R_blob["Encrypted change files<br/>and one encrypted snapshot"]
    R_meta["What it can see:<br/>which group, when, how big,<br/>which devices are connected"]
    R_no["What it cannot do:<br/>read amounts or names,<br/>merge, hold the key"]
  end

  subgraph DB["Device B (trusted)"]
    direction TB
    B_dec["Decrypt"]
    B_key["Sync key<br/>came with the join code"]
    B_rows["Plain rows<br/>after the merge"]
    B_key --> B_dec
    B_dec --> B_rows
  end

  A_enc -->|"blob"| R_blob
  R_blob -->|"blob"| B_dec
  A_key -.->|"join code, shown on A, pasted or scanned on B,<br/>never through the relay"| B_key

  classDef plain fill:#FDE8BA,stroke:#7A4B00,color:#2B1530
  classDef secret fill:#F9DDD7,stroke:#B3203A,color:#2B1530
  classDef opaque fill:#C9CDD3,stroke:#566273,color:#2B1530
  class A_rows,B_rows,A_set plain
  class A_key,B_key secret
  class R_blob opaque
```

And how one incoming change is merged on a device. The rules are the table in issue #38, still to be confirmed one by one.

```mermaid
flowchart TD
  IN["Encrypted change arrives"] --> DEC["Decrypt with the sync key"]
  DEC --> KIND{"What kind of row?"}
  KIND -->|"a tag or person link"| LINK["Keep the links from both sides"]
  KIND -->|"any other row"| TOUCHED{"Changed here too,<br/>since the last sync?"}
  TOUCHED -->|"no"| APPLY["Apply it"]
  TOUCHED -->|"yes"| LATER{"Which edit or delete<br/>is later?"}
  LATER -->|"theirs"| APPLY
  LATER -->|"ours"| KEEP["Keep our whole row"]
  LINK --> FIX
  APPLY --> FIX
  KEEP --> FIX
  FIX["Tidy up<br/>a deleted category, wallet or shop that is in use comes back,<br/>a receipt with no lines goes,<br/>both halves of a transfer come from one device"]
  FIX --> SAVE[("Write to local SQLite")]
```

## Open

- **Change log format:** what one change looks like, and whether a file holds one change or a batch.
- **Relay API:** the endpoints, and how the relay knows a device belongs to a group when it cannot see the key.
- **Retention:** how long the relay keeps changes, how it knows every device collected them, and when the snapshot is made fresh.
- **Exact merge rules:** each row of the table in issue #38, plus wrong clocks and the same name made on two devices.
- **The join code:** its exact form, and what the QR opens on a phone.
- **Where the key sits on a device:** proposed is the device settings of the profile, so a password on the profile protects it too.

## For agents

- Source of the decisions: the brainstorm session of 2027-01-02. Nothing here is built.
- The map of this effort is `map.md` beside this file. The older direction, direct between browsers only, is `spec.md` and GitHub issue #38: the transport there is outdated, the merge part and the conflict table are the starting point.
- Background: `docs/planning/platform-roadmap.md` (Sync), `docs/adr/0003-version-1-tables-are-shaped-for-sync.md`, `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`, `docs/adr/0007-the-desktop-app-keeps-the-database-in-the-webview.md`.
- Every Mermaid block here was parsed with `@mermaid-js/mermaid-cli`.
