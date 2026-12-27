# 01: The desktop build flag

**What to build:** the **Desktop app** is built from the same code as the **Web app** with one flag, set by the desktop scripts. With the flag, the app has no service worker, no install manifest and no update prompt, does not ask for lasting storage, and shows no settings lines about lasting storage or "Works offline". The build of the **Web app** gives the same output as today.

Spec: `../spec.md` (One build flag; user stories 1 to 3, 10 to 12, 57).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `pnpm desktop` and `pnpm desktop:build` build the page with the flag on; `pnpm build` and `pnpm dev` build it with the flag off
- [x] The rest of the app reads the flag as one constant, and a test can set it. Nothing asks the browser whether it is inside Tauri
- [x] With the flag on, the built page holds no service worker file and no install manifest
- [x] With the flag on, the start of the app neither registers a service worker nor asks for lasting storage, so the console of the window shows no "Offline support failed to start"
- [x] With the flag on, the app shell shows no update prompt, and the commands of the update are not in the command palette
- [x] With the flag on, the Settings page shows neither the lasting storage line with its button nor "Works offline". "Version" stays
- [x] With the flag off, the Settings page and the start of the app are as today, and every existing test passes unchanged
- [x] The service worker and offline e2e tests of the **Web app** pass on `pnpm build && pnpm e2e`
- [x] The built **Desktop app** opens on "Choose your main currency" with no earlier data, checked once by hand in the built app

## Answer

The desktop scripts run Vite in the mode `desktop`. `isDesktopApp` in `src/shared/desktop` is true only in that mode, and the start of the app, the app shell, the Settings page and the command that asks again for storage read it. The Vite config leaves out the PWA plugin in that mode.

- **Existing tests:** no assertion changed. Two mocks in the tests of the app shell and the Settings page did, for the new desktop cases.
- **Start of the app:** no unit test covers it. The built desktop page holds neither the registration nor the request for storage.
- **Built app:** it opened on "Choose your main currency" with no earlier data on 2026-12-27.
- **E2e:** every test passes in Chrome and WebKit, one is skipped. WebKit tests failed at first, none of them from the flag:
  - WebKit kept the storage of 7,079 origins of past tests in the home folder and read it at every start, so tests ran out of time. The Playwright config now gives it a home of its own that each run empties.
  - Two receipt tests pressed a key before their page was open, and now wait.
  - The list took the keyboard from the command palette when the matches of a search arrived after the palette was opened. This was a fault of the app, and is fixed.
- **`dist`:** both builds write there, so run `pnpm build` before the e2e tests or before publishing the **Web app**.
