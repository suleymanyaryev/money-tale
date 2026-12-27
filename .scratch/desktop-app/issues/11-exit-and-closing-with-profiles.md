# 11: Exit and closing with profiles

**What to build:** **Exit** writes the automatic backup before it leaves when something changed, and the window closes from every screen.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 10

**Status:** ready-for-agent

- [ ] Exit after a change writes the file of the profile, a **Protected backup** when it has a password, and then shows the **Profile choice**
- [ ] Exit with nothing changed since the last automatic backup writes nothing
- [ ] The data is hidden at once on Exit. A write that hangs holds Exit for about 5 seconds at most, and the backup is still due when the profile is next opened
- [ ] A failed write does not keep Exit from leaving, and the backup is still due
- [ ] The window closes, by its button and by Cmd+Q, on the Profile choice at the start, on the Profile choice after an Exit, and in a profile after a refresh. Checked in a throwaway build with a temporary home folder
- [ ] In the **Desktop app** the dialog that deletes a profile says that its automatic backups stay in their folder. In the **Web app** the dialog is as on `main`
- [ ] Exit in the **Web app** is as on `main`
