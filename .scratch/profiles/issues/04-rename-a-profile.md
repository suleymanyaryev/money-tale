# 04: Rename a profile

**What to build:** on the **Profile choice**, "⋯" on a row offers Rename. The name becomes a field in the row; Enter saves it and Escape leaves it. The new name shows beside **Exit** at once, also in a tab that has the profile open.

Spec: `../spec.md` (Part 1: Rename and delete; Exit in the app; user stories 10, 44, 45, 47, 51). Sketch: `../sketches.html`, F.

**Blocked by:** 03

**Status:** ready-for-agent

- [x] Each row of the profile choice has a "⋯" button with a name for screen readers, reachable by keyboard, that opens a menu with Rename
- [x] Rename turns the name into a field in the row, with the name selected. Enter saves, Escape leaves the name as it was
- [x] An empty name and a name of another profile are refused with the messages of the new profile screen. Saving the profile's own name, also with other capitals, is accepted
- [x] "Main" is renamed like any other profile, and its file stays `money-tale.db`
- [x] After a rename, opening the profile shows the new name in the sidebar's exit row and in the "Profile" group of Settings
- [x] A tab that has the profile open shows the new name without a reload
- [x] There is no rename inside an open profile
- [x] The rule for renaming to the profile's own name is built test-first
- [x] A story for the row while it is renamed, and an end-to-end test of a rename seen in a second tab

## Answer

Each row of the profile choice has a "⋯" button named "Actions for <name>" with a menu (Base UI), which holds Rename. Rename puts a field with "Save" in the row (`rename-profile.tsx`). The name rules are those of the new profile screen, over the names of the other profiles. `writeList` now tells its own page too, not only other tabs.

Checked: unit and page tests, stories, `e2e/profiles.test.ts` (a rename of the "Main" from earlier data, seen in a second tab) in Chrome and WebKit, and the built app by hand. No rename inside an open profile: the menu is used by the profile row only.
