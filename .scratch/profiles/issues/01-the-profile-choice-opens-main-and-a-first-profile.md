# 01: The profile choice opens "Main" and a first profile

**What to build:** the first working slice of "one page load, one profile". A new tab shows the **Profile choice**. A browser that holds data from before this change shows one profile, "Main", and opening it shows everything that was there. A browser with no data asks to create the first profile, by name only, and opens it on the first start question. A refresh stays in the open profile.

Spec: `../spec.md` (Part 1: The list of profiles; One page load, one profile; The profile choice; New profile; Where the code goes; user stories 1 to 3, 5 to 9, 11, 12, 14, 24, 29, 33, 35). Sketches: `../sketches.html`, A and E. Reasons: `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] With no list of profiles and a `money-tale.db` in the browser's storage, the app writes the list with one profile, "Main", that points at that file, and shows the profile choice with "Main" focused
- [x] Enter on "Main" reloads into it, and the wallets and transactions that were in the file show. The end-to-end test makes this starting state itself: it copies a profile's file to `money-tale.db` in the browser's storage and removes the list and the tab's open profile
- [x] With no list and no such file, the new profile screen shows, with the name "Main" filled in and selected and no "Cancel". Nothing is written until a profile is created
- [x] An emptied name, or one of only spaces, shows "Give the profile a name" and creates nothing. The name is saved trimmed
- [x] A created profile gets a file named after its id, never `money-tale.db`, and opens on the first start question: main currency, or a backup to restore
- [x] The database is created from the open profile's file name, and the app's code is loaded only once a profile is open. The profile choice loads nothing that creates the database
- [x] A refresh comes back into the open profile on the same address
- [x] A new tab shows the profile choice. Opened on an address such as `/debts`, it lands on that address after a profile is chosen
- [x] A tab whose open profile is no longer in the list shows the profile choice
- [x] The profile choice works by keyboard: arrow keys move through the rows and Enter opens. It has the theme last used on the device
- [x] Two tabs of the same profile show each other's changes, as before
- [x] The pure rules are built test-first: the name check, and the list (add, "Main" from earlier data, no list against an empty list)
- [x] The existing end-to-end tests pass: the helper that answers the first start question creates a profile first, and the tests that open a second tab open the same profile there
- [x] The speed test reads the profile's file name from the list and no longer names `money-tale.db`
- [x] `docs/architecture.md` lists the `profiles` feature, and the comment in the database module that forbids changing the file name says what holds now: the file of an existing profile never changes
- [x] Stories for the profile choice (one profile, several, a long name) and the new profile screen (first profile, the empty-name message)
- [x] If a rule of `pnpm check` has to change for the new entry point, the agent asks the user first

## Answer

- `src/main.tsx` asks which profile the tab has open. With one it loads `src/open-app.tsx` (the router and every page); with none it shows `ProfilesPage`. In the built app the profile screens load only the entry chunk: no PowerSync and no SQLite.
- `src/shared/profile/tab-profile.ts` keeps the tab's open profile (id and file) in `sessionStorage`. `src/db/database.ts` takes its file name from it, and `src/db/profile-files.ts` looks for a file without creating a database.
- `src/features/profiles` holds the list (in `localStorage` under `profiles`), its rules, the profile choice and the new profile screen. "Main" from earlier data has the id `main`.
- The name check refuses only an empty name. A taken name comes with ticket 02, which also gives the new profile screen its empty name and "Cancel".
- When the browser's storage cannot be looked into, nothing is written and "Your data could not be opened" shows, now `shared/ui/data-not-opened.tsx`.
- The Storybook preview gives stories a tab profile, as the database module loads only with one.
- WebKit end-to-end tests time out when the laptop is loaded, also on the branch before this ticket (7 of them with the default workers). With `--workers 2`, 40 of 41 passed, and the one that failed then passed 8 times in a row.
