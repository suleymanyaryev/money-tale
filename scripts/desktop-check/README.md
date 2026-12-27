# Checking the desktop app in a real window

Tests replace Tauri, so what WebKit, the window and the disk do shows only in the built app. This makes a build with its own identifier and a temporary home folder, and drives its window. The user's real app, `com.suleymanyaryev.moneytale`, is never started for a check.

```sh
scripts/desktop-check/check.sh build                              # the app as "Money Tale Check", and the driver
scripts/desktop-check/check.sh start                              # CHECK_HOME=<folder> for another home
scripts/desktop-check/check.sh ax tree                            # what shows, and which element has the keyboard
scripts/desktop-check/check.sh ax press AXButton "=Create"        # "=" matches the whole name, without it a part
scripts/desktop-check/check.sh ax type "Cash"
scripts/desktop-check/check.sh ax key q cmd                       # Cmd+Q
scripts/desktop-check/check.sh ax menupress AXMenuItem "=Quit Money Tale"
scripts/desktop-check/check.sh ax contextmenu AXWebArea "" Back   # also Forward and Reload
scripts/desktop-check/check.sh ax close                           # the close button
scripts/desktop-check/check.sh gone                               # waits 6 seconds for the app to go
scripts/desktop-check/check.sh stop
```

- The files are in `src-tauri/target/desktop-check/home/Documents/MoneyTale` and `Downloads` beside it. Delete `home` for a first start.
- `press`, `focus` and `contextmenu` wait 10 seconds at most for the element. `tree` and `find` show what is there now.
- "Quit Money Tale" without `=` also matches "Force Quit" in the Apple menu.
- The file and folder windows of the system run in another process. `ax gkey` and `ax gtype` reach them, and send nothing unless the app is in front: `ax activate`, then `ax gkey g cmd shift`, `ax gtype <path>`, `ax gkey return`.
- A write that hangs: `mkfifo` in place of `money-tale-unfinished.json`. One that fails: `chmod a-w` on the folder.
- The driver needs the right to accessibility, which only the user gives. A question of macOS for access is the user's to answer.
- This cannot show the real Documents folder, iCloud Drive, or a question of macOS for access to them. Leave those to the user, with exact steps.
