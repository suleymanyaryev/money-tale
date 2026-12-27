# 10: A backup folder for each profile

**What to build:** each **Profile** writes its automatic backups into a folder of its own, so that two profiles never replace or delete each other's files.

Spec: `../spec.md` (Addendum: profiles).

**Blocked by:** 09

**Status:** resolved

- [x] With the profiles "Main" and "Wife" both changed on one day, `Documents/MoneyTale/Main/` and `Documents/MoneyTale/Wife/` each hold that day's file, with their own data
- [x] Of 31 files in the folder of one profile the oldest is deleted, and no file of another profile is touched
- [x] A profile whose folder name is taken at its first automatic backup takes the next free one, `Main 2`, and stays with it on later runs and starts
- [x] After a rename the next automatic backup goes into a folder of the new name, and the old folder is as it was
- [x] The profile "Home/work" writes into `Home-work`, and a name of dots only leaves the backup folder never
- [x] The same holds inside a chosen folder. A chosen folder that is missing is a failure and is not made
- [x] The automatic backup of a profile with a password is a **Protected backup**, and no readable text of it is written, also not into `money-tale-unfinished.json`
- [x] Settings shows the folder that the files of the open profile go into, and the failure message names it
- [x] The capabilities of Tauri allow no more than this needs, checked in a throwaway build with a temporary home folder
- [x] The rules for the name of the folder are pure functions with unit tests

## Answer

A profile takes the first free folder of its name and remembers it as the device setting `automatic-backup-taken-folder`, with the name and the chosen folder it was taken for. It keeps the folder until one of the two changes.

- **Checked in a throwaway Tauri build** with another identifier and a temporary home: the app's own folder functions with the real plugins, odd names, refused paths, and a subfolder of a chosen folder also after a restart. The folder was granted in code, not through the folder window.
- **A folder chosen in an earlier build** has to be chosen once more, as its right does not cover the folders inside. Until then the failure message shows.
- **The right to a chosen folder** now covers everything inside it.
- **Own folder deleted by the user:** it is made again. `Documents/MoneyTale` deleted after a first backup is a failure, as before.
- **Known and left:** any change of the name takes a new folder, also one of capitals only. Only the last place is remembered, so folder A, then B, then A again gives `Main 2` in A. If a profile's folder is deleted and another profile then takes the same name, the two share it.
- **Files from before profiles** stay at the top of `Documents/MoneyTale` and are never counted or deleted.
