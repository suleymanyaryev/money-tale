# 12: Close-out with profiles

**What to build:** the built app is checked whole again with **Profiles**, and the documents say what was built.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] Data written by the build from before profiles shows as "Main" in the built app, with everything in it
- [ ] A profile with a password can be made, exited and opened again in the built app, and a wrong password opens nothing
- [ ] In the built app, backups by hand, the **Safety copy**, the CSV export and restoring work in a profile with a password and in one without
- [ ] In the built app, the folders of tickets 10 and 11 are on disk after ten minutes, after Cmd+Q and after Exit
- [ ] `docs/planning/feature-scope.md`, `docs/architecture.md`, `GLOSSARY.md` and the README say how the automatic backup and profiles work together
- [ ] `pnpm check`, `pnpm e2e` and `pnpm e2e:webkit` pass on the final code
- [ ] What is left for the user to check by hand is written down with its steps
