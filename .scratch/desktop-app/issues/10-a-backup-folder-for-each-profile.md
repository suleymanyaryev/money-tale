# 10: A backup folder for each profile

**What to build:** each **Profile** writes its automatic backups into a folder of its own, so that two profiles never replace or delete each other's files.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] With the profiles "Main" and "Wife" both changed on one day, `Documents/MoneyTale/Main/` and `Documents/MoneyTale/Wife/` each hold that day's file, with their own data
- [ ] Of 31 files in the folder of one profile the oldest is deleted, and no file of another profile is touched
- [ ] A profile whose folder name is taken at its first automatic backup takes the next free one, `Main 2`, and stays with it on later runs and starts
- [ ] After a rename the next automatic backup goes into a folder of the new name, and the old folder is as it was
- [ ] The profile "Home/work" writes into `Home-work`, and a name of dots only leaves the backup folder never
- [ ] The same holds inside a chosen folder. A chosen folder that is missing is a failure and is not made
- [ ] The automatic backup of a profile with a password is a **Protected backup**, and no readable text of it is written, also not into `money-tale-unfinished.json`
- [ ] Settings shows the folder that the files of the open profile go into, and the failure message names it
- [ ] The capabilities of Tauri allow no more than this needs, checked in a throwaway build with a temporary home folder
- [ ] The rules for the name of the folder are pure functions with unit tests
