# 08: Close-out: the built app against issue #63

**What to build:** the first version of the **Desktop app** is checked whole, in the built app, against the acceptance criteria of GitHub issue #63, and the documents say what was built.

Spec: `../spec.md` (all of it; Testing Decisions, "No test drives the Tauri window").

**Blocked by:** 03, 05, 06, 07

**Status:** ready-for-agent

- [ ] The built app makes no network connection while it opens and is used. A start with Wi-Fi off is left for the user and said so
- [ ] A wallet and a transaction entered in the built app are there after quitting and reopening, and after the app is built again and replaced. A restart of the Mac is left for the user and said so
- [ ] "Back up now", the **Safety copy** and the CSV export each leave a file on disk that opens
- [ ] A **Backup** made in the **Web app** restores in the **Desktop app**, and one made in the **Desktop app** restores in the **Web app**
- [ ] With the 20,000 transactions of the speed test restored, the app opens and finds as in the trial; the timings are written beside those of ADR 0006 only if they differ
- [ ] The **Web app** installs and works offline as before: `pnpm build && pnpm e2e` passes
- [ ] No `@tauri-apps/*` import is outside `src/shared/desktop`, checked against the whole merged branch
- [ ] Nothing of the **Desktop app** runs or shows in the **Web app**, checked against the whole merged branch
- [ ] In the **Desktop app**, the screen shown when the data was saved by a newer version says to build the newer version, and does not say that a reload gets it. In the **Web app** the text stays as it is
- [ ] The README says how to build and open the **Desktop app** and where its data and its automatic backups are
- [ ] `docs/planning/feature-scope.md` says the first version is built, and the list of later versions no longer names the automatic backup as later for the **Desktop app**
- [ ] `pnpm check` passes
- [ ] The acceptance criteria of issue #63 are reported to the user one by one; the issue itself is not edited
