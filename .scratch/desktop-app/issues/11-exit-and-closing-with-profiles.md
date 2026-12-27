# 11: Exit and closing with profiles

**What to build:** **Exit** writes the automatic backup before it leaves when something changed, and the window closes from every screen.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 10

**Status:** resolved

- [x] Exit after a change writes the file of the profile, a **Protected backup** when it has a password, and then shows the **Profile choice**
- [x] Exit with nothing changed since the last automatic backup writes nothing
- [x] The data is hidden at once on Exit. A write that hangs holds Exit for about 5 seconds at most, and the backup is still due when the profile is next opened
- [x] A failed write does not keep Exit from leaving, and the backup is still due
- [x] The window closes, by its button and by Cmd+Q, on the Profile choice at the start, on the Profile choice after an Exit, and in a profile after a refresh. Checked in a throwaway build with a temporary home folder
- [x] In the **Desktop app** the dialog that deletes a profile says that its automatic backups stay in their folder. In the **Web app** the dialog is as on `main`
- [x] Exit in the **Web app** is as on `main`

## Answer

The `backup` feature says in `shared/profile/pending-writes.ts` what to write at Exit, and Exit starts it while the tab still knows its profile. `writeAutomaticBackup` reads the name and the key when it is called. Every page of the **Desktop app** listens for the close from `main.tsx`.

- **Proven in a real window first:** after an Exit neither the close button nor Quit closed the app, as Tauri keeps the listener of a page that is gone. With the fix the window closed from every screen tried.
- **Found and fixed:** after an Exit from a page other than Transactions, the profile stayed on "Opening your data…". WebKit keeps the page that was left, and its database worker holds the files. The **Desktop app** now replaces the page.
- **Checked in the real window:** Exit with and without a password, with nothing changed, with a write that hangs (5.1 to 5.3 s) and one that fails, and deleting a profile after a hung Exit.
- **Left for ticket 12:** Back from the menu of the right mouse button after an Exit hangs in the same way.
- **Known and left:** a close pressed in the moment of a reload does nothing, and works when pressed again. A write that fails at Exit shows no message and stays due.
- **Not checked:** the web app in real Safari may hang in the same way after an Exit (GitHub #67).
- **e2e:** "keeps data after the browser restarts" failed once in WebKit again, then passed 8 times alone and in a second full run.
