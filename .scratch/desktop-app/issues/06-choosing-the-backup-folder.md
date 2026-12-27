# 06: Choosing the backup folder

**What to build:** in the **Desktop app**, the settings show the folder the automatic backup writes into, and a button opens the system's folder window so I can choose another. The folder is a **Device setting**, and the one I chose still works after I quit and reopen the app.

Spec: `../spec.md` (The automatic backup, "The folder" and "A chosen folder after a restart"; user stories 42, 44 to 47).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] The Backup group of Settings shows the folder in use, `Documents/MoneyTale` until another is chosen, in the **Desktop app** only
- [ ] A button there opens the system's folder window. Choosing a folder makes the next automatic backup go there; Cancel changes nothing
- [ ] The button has a name and is reached by keyboard like the other settings
- [ ] The folder is a **Device setting**: it is not in a **Backup**, and a restore leaves it as it was
- [ ] The app is given the right to write into the chosen folder again after a restart, without asking. The check of this by hand in the built app is in ticket 08
- [ ] Choosing a folder does not move or delete the files in the old one
- [ ] A chosen folder that is later missing is not made again: the write fails, as in ticket 04
- [ ] It works in light and dark and is readable at phone width
