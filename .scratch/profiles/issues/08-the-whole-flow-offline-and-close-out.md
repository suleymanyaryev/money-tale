# 08: The whole flow offline, and close-out

**What to build:** one end-to-end run through everything with the network off, a last check of the rules that speak of "every", "all" and "no" on the merged branch, and a short list for the user to run in real Safari.

Spec: `../spec.md` (Testing Decisions; Out of Scope; user story 60). Acceptance criteria: GitHub issue #62.

**Blocked by:** 04, 05, 07

**Status:** ready-for-agent

- [ ] One end-to-end test in the built app with the network off: create "Real" with a password, add a transaction, refresh, exit, open it again with the password, rename it, back it up, create and delete a second profile. Every step works
- [ ] Each of the 15 acceptance criteria of issue #62 has an end-to-end test that passes in Chrome and WebKit; a missing one is added here
- [ ] Checked again on the merged branch: every tab of a profile closes on exit and on delete; no tab of another profile reacts to an exit, a delete or a restore; no file of a profile with a password is readable; nothing in the app renames or deletes a profile from inside an open one
- [ ] The built screens are looked at with `playwright-cli` in light and dark, against sketches A, E, F, J and L, at desktop and phone width
- [ ] `pnpm check` passes, and `pnpm build && pnpm speed` shows no slower figures than before the feature
- [ ] The ticket ends with a list for the user to run once in real Safari on the Mac: create a profile with a password, enter, refresh, exit, open with a wrong and the right password, back up, restore the protected file, delete
- [ ] `docs/planning/feature-scope.md` no longer says "Not in version 1" over "Profiles" if the user decides to ship it; the agent asks, and changes nothing there unasked
