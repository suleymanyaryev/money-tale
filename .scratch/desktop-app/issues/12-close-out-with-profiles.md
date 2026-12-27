# 12: Close-out with profiles

**What to build:** the built app, under another identifier and with a temporary home folder, is checked whole again with **Profiles**, and the documents say what was built.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 11

**Status:** resolved

- [x] Data written by the build from before profiles shows as "Main" in the built app, with everything in it
- [x] A profile with a password can be made, exited and opened again in the built app, and a wrong password opens nothing
- [x] After an Exit and after opening the profile again, Back and Forward from the menu of the right mouse button never leave the **Desktop app** on "Opening your data…", and never show the data of a profile that was left
- [x] In the built app, backups by hand, the **Safety copy**, the CSV export and restoring work in a profile with a password and in one without
- [x] In the built app, the folders of tickets 10 and 11 are on disk after ten minutes, after Cmd+Q and after Exit
- [x] `docs/planning/feature-scope.md`, `docs/architecture.md`, `GLOSSARY.md` and the README say how the automatic backup and profiles work together
- [x] `pnpm check`, `pnpm e2e` and `pnpm e2e:webkit` pass on the final code
- [x] What is left for the user to check by hand is written down with its steps

## Answer

The checks were done on 2026-12-27 in the built app under another identifier, with a temporary home folder.

- **Back after an Exit, found and fixed:** WebKit keeps the page that is left, with its database worker holding the files, so the next page stayed on "Opening your data…". "Open Link" in the menu of the right mouse button did the same. The **Desktop app** now ends the worker of such a page, and starts the page over when it comes back.
- **Data from before profiles:** wallets and transactions entered in a build of 58720f5 were all there under "Main".
- **e2e in WebKit, found and fixed:** "keeps data after the browser restarts" failed as the two workers of the tests shared one emptied home folder. Each worker has its own now. The app was never at fault.
- **Known and left:** a close pressed while a slow write holds Exit is lost when the page goes, and works when pressed again. Back from an open profile can show the **Profile choice**; a reload returns to the profile.
- **Not run again on the final code in a real window:** Exit with a write that hangs or fails, a chosen folder, a taken folder name and a rename. Tickets 10 and 11 saw them.
- **Left for the user:** the real Documents and Downloads folders with profiles, a chosen folder through the folder window, a restart of the Mac, a start with Wi-Fi off, a request of macOS for access, and the user's own data under "Main".
- **Not checked:** the web app in real Safari may hang after an Exit in the same way (GitHub #67).
