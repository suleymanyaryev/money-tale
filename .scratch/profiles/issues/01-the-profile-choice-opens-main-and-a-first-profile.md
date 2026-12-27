# 01: The profile choice opens "Main" and a first profile

**What to build:** the first working slice of "one page load, one profile". A new tab shows the **Profile choice**. A browser that holds data from before this change shows one profile, "Main", and opening it shows everything that was there. A browser with no data asks to create the first profile, by name only, and opens it on the first start question. A refresh stays in the open profile.

Spec: `../spec.md` (Part 1: The list of profiles; One page load, one profile; The profile choice; New profile; Where the code goes; user stories 1 to 3, 5 to 9, 11, 12, 14, 24, 29, 33, 35). Sketches: `../sketches.html`, A and E. Reasons: `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] With no list of profiles and a `money-tale.db` in the browser's storage, the app writes the list with one profile, "Main", that points at that file, and shows the profile choice with "Main" focused
- [ ] Enter on "Main" reloads into it, and the wallets and transactions that were in the file show. The end-to-end test makes this starting state itself: it copies a profile's file to `money-tale.db` in the browser's storage and removes the list and the tab's open profile
- [ ] With no list and no such file, the new profile screen shows, with the name "Main" filled in and selected and no "Cancel". Nothing is written until a profile is created
- [ ] An emptied name, or one of only spaces, shows "Give the profile a name" and creates nothing. The name is saved trimmed
- [ ] A created profile gets a file named after its id, never `money-tale.db`, and opens on the first start question: main currency, or a backup to restore
- [ ] The database is created from the open profile's file name, and the app's code is loaded only once a profile is open. The profile choice loads nothing that creates the database
- [ ] A refresh comes back into the open profile on the same address
- [ ] A new tab shows the profile choice. Opened on an address such as `/debts`, it lands on that address after a profile is chosen
- [ ] A tab whose open profile is no longer in the list shows the profile choice
- [ ] The profile choice works by keyboard: arrow keys move through the rows and Enter opens. It has the theme last used on the device
- [ ] Two tabs of the same profile show each other's changes, as before
- [ ] The pure rules are built test-first: the name check, and the list (add, "Main" from earlier data, no list against an empty list)
- [ ] The existing end-to-end tests pass: the helper that answers the first start question creates a profile first, and the tests that open a second tab open the same profile there
- [ ] The speed test reads the profile's file name from the list and no longer names `money-tale.db`
- [ ] `docs/architecture.md` lists the `profiles` feature, and the comment in the database module that forbids changing the file name says what holds now: the file of an existing profile never changes
- [ ] Stories for the profile choice (one profile, several, a long name) and the new profile screen (first profile, the empty-name message)
- [ ] If a rule of `pnpm check` has to change for the new entry point, the agent asks the user first
