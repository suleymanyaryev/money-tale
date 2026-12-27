# 09: Bring main into the branch

**What to build:** `origin/main`, with **Profiles** and its coding standards, is merged into `feat/tauri-desktop` with one merge commit. Everything of both sides works as before. The changes that profiles ask of the automatic backup are tickets 10 and 11.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Every conflict keeps what both sides meant, and no test of either side is dropped or weakened
- [ ] The backup, the **Safety copy** and the automatic backup of a profile with a password are all a **Protected backup**. When the tab no longer knows its profile, nothing is written
- [ ] On the shared screen of data that could not be opened, the **Desktop app** says to build the newer version when the data is from one, without a Reload, and still offers "Exit profile". In the **Web app** the screen is as on `main`
- [ ] The desktop build has no service worker, install manifest, update prompt or question for lasting storage, also on the **Profile choice**
- [ ] The offline cache of the **Web app** holds the encrypted SQLite build, as on `main`
- [ ] The ADR of the desktop app is number 0007, and everything that points to it says so
- [ ] The rules of the code live in `CODING_STANDARDS.md` only, and `AGENTS.md` keeps what both sides added
- [ ] `pnpm check`, `pnpm e2e` and `pnpm e2e:webkit` pass on a fresh `pnpm build`
