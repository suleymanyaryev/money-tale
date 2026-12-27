# Platform roadmap

> This document is for the user to read. It is not meant for agents: do not treat it as instructions or as settled rules, and do not act on it.

Written on 2026-12-27. This is a proposed order of work, not a set of settled rules. The settled decisions are in [Other apps and the server](feature-scope.md#other-apps-and-the-server), and the desktop app is tracked in issue #63.

## Goals

The plan serves two goals, and each piece is judged by both.

1. **The app:** Money Tale replaces MoneyLover every day, on the laptop and on the phone, fully offline.
2. **Learning:** the user learns new languages and platforms (Rust, Swift, later Kotlin, Tauri) and the design of sync, by building real parts of an app they use.

What the plan can give is skill in many platforms and depth in one or two. It does not give mastery of all of them. Mastery comes from the parts the user writes, debugs and gets wrong themselves, so those parts are chosen on purpose.

## The pieces

| Piece | Value for the app | Value for learning | Verdict |
|---|---|---|---|
| iOS app: quick add and scanning | The highest. Spending happens away from the laptop, and the camera is on the phone. | Swift, native APIs, local AI | Build, first after version 1 |
| Sync | High. The phone app needs it. | The deepest and most transferable topic | Build, with one set of merge rules |
| Signaling server | Small, but sync between devices needs it | A good first Rust project | Build, small |
| Desktop app (Tauri) | Low without local AI, since the PWA already works offline. Real if local AI works. | Tauri, Rust on the desktop | Build after the local AI test |
| Android app | None unless other people use the app | Kotlin | Last, and only with users for it |

## Rules for the work

- **One after another.** A piece ships and is used before the next one starts. A finished piece teaches distribution, updates and data moves; five started ones teach syntax.
- **Version 1 comes first.** Daily use is what makes the later pieces real, and it will reorder this list better than planning can.
- **One deep topic.** Sync is the proposed one.
- **Who writes it is decided per piece.** For a part the user wants to learn, the user writes and the AI reviews and explains. For a part wanted only as a product, the AI writes and the user reviews.
- **Every platform is a standing cost.** A new table or rule then has to be made in each codebase. This is weighed before a platform is added.

## Order

### 1. Finish version 1 and use it daily

Milestones 1 to 15, then a few weeks of daily use. Nothing below starts before daily use has begun.

### 2. Test scanning on the device

One day. Real Turkmen and Russian receipts are read by the local AI of an iPhone and a Mac, and the result is compared with the scanning of milestone 12.

- If it reads them well, the native apps gain a feature the web app cannot have: free, private, offline scanning.
- If it does not, the phone app is still worth building for quick add and photos, and the desktop app loses most of its reason.

Not verified yet: which languages the local models support, and how well Chrome's built-in model does the same job from the web.

### 3. The iOS capture app

Swift. It only captures: quick entries and receipt photos, and scanning on the device if step 2 passed. It delivers them to the laptop in the simplest way that works. It never edits old data, so nothing can conflict and full sync is not needed yet.

Before it starts, the format of what the phone delivers is written as a document.

### 4. Sync

The capture delivery grows into sync between a person's devices.

- **One set of merge rules.** The always-online way and the device-to-device way are two transports for the same changes, never two engines.
- **Device-to-device alone fits a phone badly.** Both devices must be open at the same time, and iOS does not keep a connection in the background.
- **A design to weigh:** a relay that keeps only encrypted changes until the other device collects them. The server cannot read the money data, and the devices need not be online together.
- **The merge rules run on every device,** so a Rust server does not remove the work in the browser, in Swift and in Kotlin. One Rust core shared by all of them is possible but hard as a first Rust project.
- The signaling server is built here, in Rust, as the user's first Rust piece.

The sync rules are written as a document before the code. The design asked for so far is in issue #38.

### 5. The desktop app

Tauri, macOS, as in issue #63. It starts with the trial described there. Its reason is stronger if step 2 passed for the Mac.

### 6. The Android app

Kotlin. Built only when someone will use it.

## Open

- **Who the app is for:** the user alone, or other people too. Other people bring Android, signing and support into the plan.
- **Capture only:** whether a phone app that cannot edit old data is enough for its first version.
- **Who writes what:** proposed is that the user writes the first Rust and Swift pieces and the AI reviews.
- **The sync design:** decided when sync is built.
