# 08: Close-out: the built app against issue #63

**What to build:** the first version of the **Desktop app** is checked whole, in the built app, against the acceptance criteria of GitHub issue #63, and the documents say what was built.

Spec: `../spec.md` (all of it; Testing Decisions, "No test drives the Tauri window").

**Blocked by:** 03, 05, 06, 07

**Status:** resolved

- [x] The built app makes no network connection while it opens and is used. A start with Wi-Fi off is left for the user and said so
- [x] A wallet and a transaction entered in the built app are there after quitting and reopening, and after the app is built again and replaced. A restart of the Mac is left for the user and said so
- [x] "Back up now", the **Safety copy** and the CSV export each leave a file on disk that opens
- [x] From ticket 02: "Back up now" opens the save window with `money-tale-<today>.json` proposed, in the folder macOS remembers. After Cancel nothing shows and "Last backup" is unchanged; after Save it changes
- [x] From ticket 02: the CSV export opens the save window with `money-tale-transactions-<today>.csv` proposed. After Cancel nothing shows; after Save the file opens in Numbers with Cyrillic and Turkmen letters right
- [x] From ticket 03: a restore over data in the built app leaves the **Safety copy** in the real Downloads folder, also when macOS asks for access first, and the message says where it is (no request for access appeared, so that part is not checked)
- [x] A **Backup** made in the **Web app** restores in the **Desktop app**, and one made in the **Desktop app** restores in the **Web app**
- [x] From ticket 04: after a change, pressing Cmd+Q in the built app leaves the file in the real `Documents/MoneyTale`, also when macOS asks for access first (no request for access appeared, so that part is not checked)
- [x] From ticket 06: after quitting and reopening the built app, an automatic backup into the chosen folder succeeds without any question (checked with a folder in `/private/tmp`, not in Documents or iCloud Drive)
- [x] From ticket 07: when the chosen folder is gone, an automatic backup in the built app shows the message with that folder
- [x] With the 20,000 transactions of the speed test restored, the app opens and finds as in the trial; the timings are written beside those of ADR 0006 only if they differ
- [x] The **Web app** installs and works offline as before: `pnpm build && pnpm e2e` passes
- [x] No `@tauri-apps/*` import is outside `src/shared/desktop`, checked against the whole merged branch
- [x] Nothing of the **Desktop app** runs or shows in the **Web app**, checked against the whole merged branch
- [x] In the **Desktop app**, the screen shown when the data was saved by a newer version says to build the newer version, and does not say that a reload gets it. In the **Web app** the text stays as it is
- [x] The README says how to build and open the **Desktop app** and where its data and its automatic backups are
- [x] `docs/planning/feature-scope.md` says the first version is built, and the list of later versions no longer names the automatic backup as later for the **Desktop app**
- [x] `pnpm check` passes
- [x] The acceptance criteria of issue #63 are reported to the user one by one; the issue itself is not edited

## Answer

The hand checks were done on 2026-12-27 in the built app, driven through accessibility and sent keys. After them came the code review of the whole branch, whose fixes were checked by tests only, not in the built app.

- **Found and fixed:** "Restore a backup" did nothing when the file window was open for a few seconds, as WebKit dropped a file field that only a script held. The field now waits in the page, in the **Web app** too.
- **Fixed after the review:** the mark of the automatic backup went off before its file was written, so an app killed during the write forgot the change. The mark now stays on until the file is there.
- **Network:** no socket of the app was seen while it opened and was used. One open for less than about 0.3 s could have been missed.
- **20,000 transactions:** opening took 3.0 s and restoring 3.0 s. Medians of the finds were 114 and 129 ms for `car`, 196 and 199 ms for `a`, with 2 of 24 at about 1.2 s. That is as in the trial, so ADR 0006 is unchanged. Scrolling was not measured again.
- **Web to desktop and back:** the web side was the built app served locally in Chrome.
- **Web bundle:** it holds about 18 KB of Tauri's bridge code and the text of the failure message. None of it runs or shows, but the output is not the same as before, as the spec asked.
- **e2e:** two tests failed once each and passed when run again: "asks before updating and never interrupts typing" in Chrome and "keeps data after the browser restarts" in WebKit. The cause is not known.
- **Left for the user:** a start with Wi-Fi off, a restart of the Mac, a chosen folder in Documents or iCloud Drive, and a request of macOS for access if one ever appears.
- **Known and left:** the file of the day is written in place, so a write cut off halfway can spoil that day's file. The files of other days are not touched.
