# 09: Bring main into the branch

**What to build:** `origin/main`, with **Profiles** and its coding standards, is merged into `feat/tauri-desktop` with one merge commit. Everything of both sides works as before. The changes that profiles ask of the automatic backup are tickets 10 and 11.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Every conflict keeps what both sides meant, and no test of either side is dropped or weakened
- [x] The backup, the **Safety copy** and the automatic backup of a profile with a password are all a **Protected backup**. When the tab no longer knows its profile, nothing is written
- [x] On the shared screen of data that could not be opened, the **Desktop app** says to build the newer version when the data is from one, without a Reload, and still offers "Exit profile". In the **Web app** the screen is as on `main`
- [x] The desktop build has no service worker, install manifest, update prompt or question for lasting storage, also on the **Profile choice**
- [x] The offline cache of the **Web app** holds the encrypted SQLite build, as on `main`
- [x] The ADR of the desktop app is number 0007, and everything that points to it says so
- [x] The rules of the code live in `CODING_STANDARDS.md` only, and `AGENTS.md` keeps what both sides added
- [x] `pnpm check`, `pnpm e2e` and `pnpm e2e:webkit` pass on a fresh `pnpm build`

## Answer

`origin/main` at 9029738 is merged. `saveBackup` is the one way of making a file for both apps: it reads the profile before anything is awaited, protects the text when there is a password, and then saves.

- **Checked in headless Chrome** with a desktop build and a stand-in for Tauri: protected files from "Back up now" and from closing, and no service worker, manifest or storage question on any screen.
- **e2e:** "keeps data after the browser restarts" failed once in WebKit, then passed 11 times alone and in a second full run.
- **Not checked yet:** anything in Tauri's own webview, such as encrypted data. Ticket 12 has it.
- **Until tickets 10 and 11:** all profiles share one backup folder, and the window probably does not close after an Exit, as Tauri keeps the close listener of a page that was reloaded.
