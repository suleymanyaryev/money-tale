# Desktop app: first version

Status: ready-for-agent

Issue: GitHub #63. Product rules: the section "Other apps and the server" of `docs/planning/feature-scope.md`, parts "Desktop app" to "Desktop app: the code". Decisions already made: `docs/adr/0007-the-desktop-app-keeps-the-database-in-the-webview.md` and `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. Words in **bold** are defined in `GLOSSARY.md`.

The points below were settled with the user on 2026-12-27. Where this spec and the feature scope differ, the feature scope is right.

## Problem Statement

I want Money Tale on my Mac as an app of its own, working with no network and no host. In a browser my data sits in browser storage, a file can only be downloaded, and nothing puts a copy of my data on disk unless I remember to ask.

A trial on 2026-12-27 showed that the **Web app** runs unchanged inside a Tauri window on macOS and keeps its data there. It also showed that the window cannot save a file from a download link, that it has no service worker, and that the webview does not promise to keep the data. So today the bare **Desktop app** opens, but "Back up now", the **Safety copy** and the CSV export leave no file, and my data has no copy outside the webview.

## Solution

The **Desktop app** is the **Web app** in one window, built from the same code with one flag. Everything it shows comes from inside the app.

"Back up now" and the CSV export open the system's save window. The **Safety copy** is written to Downloads without a question, and the app says where it is.

The **Desktop app** also writes a **Backup** by itself into a folder, `Documents/MoneyTale` unless I choose another: ten minutes after my last change and when I close the window. It keeps one file per day for the last 30 days. If the app ever opens empty, I restore the newest of those files.

The **Web app** stays exactly as it is.

## User Stories

### Opening the app

1. As the user, I want to build the **Desktop app** with one command, so that I can make it myself without signing.
2. As the user, I want the **Desktop app** to open with the network off on its first start and every later one, so that it never depends on a host.
3. As the user, I want every page and every key of the **Web app** in the **Desktop app**, so that I learn one app.
4. As the user, I want the navigation keys to keep their **Prefix**, so that both apps have one set of keys.
5. As the user, I want exactly one window, so that I never have two views of my data to keep in step.
6. As the user, I want my wallets and transactions to be there after I quit the app, so that I can trust it for daily use.
7. As the user, I want my data to be there after I build the app again and replace it, so that a new version does not cost me my data.
8. As the user, I want the **Desktop app** and the **Web app** to hold their own data, so that trying one never changes the other.
9. As the user, I want the dev window to hold its own data, so that development never touches my real data.
10. As the user, I want no update prompt in the **Desktop app**, so that it does not offer something it cannot do.
11. As the user, I want no line about lasting storage or "ready offline" in the settings of the **Desktop app**, so that the settings do not show a state that means nothing there.
12. As the user, I want the app to show its version in the settings as the **Web app** does, so that I know which build I am running.

### Saving a backup myself

13. As the user, I want "Back up now" to open the system's save window, so that I choose where the file goes.
14. As the user, I want the save window to propose the same file name as the **Web app**, so that backups from both look alike.
15. As the user, I want the save window to open in the folder macOS remembers, so that I do not navigate there each time.
16. As the user, I want the file I saved to be the same readable JSON as from the **Web app**, so that either app restores it.
17. As the user, I want the time of the last backup to change only when the file was really saved, so that the settings do not claim a backup I cancelled.
18. As the user, I want Cancel in the save window to do nothing and say nothing, so that changing my mind is not an error.
19. As the user, I want the reminder to stay due after I cancel, so that a cancelled backup does not quiet it.
20. As the user, I want a message when the file could not be written, so that I do not believe in a backup that is not there.

### Exporting CSV

21. As the user, I want the CSV export of the matches to open the save window with the name the **Web app** uses, so that I choose where it goes.
22. As the user, I want Cancel there to do nothing and say nothing, so that it behaves as "Back up now" does.
23. As the user, I want the saved CSV to open in Numbers with every character right, so that it is the same file as from the **Web app**.

### Restoring

24. As the user, I want to choose a **Backup** to restore through the system's file window, as in the **Web app**, so that restoring is the same in both.
25. As the user, I want a **Backup** made in the **Web app** to restore in the **Desktop app**, so that I can bring my data over.
26. As the user, I want a **Backup** made in the **Desktop app** to restore in the **Web app**, so that I can take my data back.
27. As the user, I want the **Safety copy** written to Downloads without a save window, so that a restore cannot be left half done by a cancelled window.
28. As the user, I want a **Safety copy** never to replace a file, with a number added when the name is taken, so that an earlier safety copy is not lost.
29. As the user, I want the message after such a restore to say "Backup restored. The data from before is in Downloads.", so that I know the file exists when I need it.
30. As the user, I want the restore to stop with nothing changed when the **Safety copy** cannot be written, so that I never replace data without a way back.
31. As the user, I want a restore into an empty app to make no **Safety copy** and to say only "Backup restored.", so that the message never names a file that is not there.
32. As the user, I want a **Backup** from a newer app to be refused in an older **Desktop app** as it is in the **Web app**, so that I know to build the app again.

### The automatic backup

33. As the user, I want the **Desktop app** to write a **Backup** by itself ten minutes after my last change, so that a file on disk exists without my asking.
34. As the user, I want every further change to start the ten minutes again, so that nothing is written while I am entering receipts.
35. As the user, I want a **Backup** written when I close the window if something changed, so that the last minutes of work are in the file.
36. As the user, I want nothing written when nothing changed since the last automatic backup, so that opening the app to look does not touch my files.
37. As the user, I want nothing written while the app is empty, so that an app that lost its data cannot write an empty file over good ones.
38. As the user, I want one file per day, named as a manual **Backup** is, so that the folder is easy to read.
39. As the user, I want a later run on the same day to replace that day's file, so that the day's file is the newest state.
40. As the user, I want the newest 30 of these files kept and older ones deleted, so that the folder does not grow without end.
41. As the user, I want only files with the name of a **Backup** ever deleted, so that anything else I keep in that folder is safe.
42. As the user, I want the folder to be `Documents/MoneyTale` until I choose another, so that the backup works from the first day with no setup.
43. As the user, I want that folder made for me the first time it is needed, so that I do not have to create it.
44. As the user, I want to choose another folder in the settings through the system's folder window, so that I can put the files where my own backups go.
45. As the user, I want the settings to show the folder in use, so that I know where to look.
46. As the user, I want the chosen folder to still work after I quit and reopen the app, so that I choose it once.
47. As the user, I want the folder to be a **Device setting**, so that it does not travel in a **Backup** to another device.
48. As the user, I want the settings to show the time of the last automatic backup, so that I can see it is working.
49. As the user, I want a message, once per start, when the automatic backup failed, so that I do not trust a backup that stopped.
50. As the user, I want that message to say which folder could not be written, so that I can fix it.
51. As the user, I want an automatic backup to count as the last backup, so that the reminder stays quiet while it works.
52. As the user, I want the reminder to come back when automatic backups have failed for longer than the reminder days, so that I am not left without any copy.
53. As the user, I want a manual **Backup** saved elsewhere not to stop the next automatic one, so that the folder still gets the newest state.
54. As the user, I want to restore after a loss with the ordinary "Restore a backup", choosing the newest file in the folder, so that there is no second way to restore.
55. As the user, I want a restore to count as a change, so that ten minutes later the folder holds the restored data.
56. As the user, I want no automatic backup in the **Web app**, so that it keeps working as today.

### The web app

57. As the user, I want the **Web app** to install and work offline in a browser as before, so that the **Desktop app** costs it nothing.
58. As the user, I want "Back up now", the **Safety copy** and the CSV export in the **Web app** to download as today, so that nothing I know changes.

## Implementation Decisions

### The shell

- The **Desktop app** is Tauri 2 around the built **Web app**, for macOS only, unsigned, with no automatic update. The bare shell from the trial is its start: app name "Money Tale", the existing icons, one window.
- The bundle identifier is `com.suleymanyaryev.moneytale` and is never changed. The data belongs to it.
- The database stays in the webview's storage, opened by the same code as in the **Web app** (ADR 0007). Nothing in the data layer changes for where the database lives.
- Rust is installed with mise at the version in `mise.toml`. The scripts are `pnpm desktop` and `pnpm desktop:build`.
- The Rust side holds no rules of the app. It only gives the page what a browser cannot: the save window, the folder window, writing, listing and deleting files, and the close of the window. Tauri's own plugins are used where they are enough; a command of our own is written only where they are not.

### One build flag

- The **Desktop app** is a separate build with one flag, set by the desktop scripts. The build of the **Web app** is not touched and gives the same output as today.
- With the flag, the build leaves out the service worker and the install manifest, and the app does not register a service worker, show the update prompt, ask for lasting storage, or show the settings lines about lasting storage and "ready offline".
- The rest of the app reads the flag as one constant. No feature asks the browser whether it is inside Tauri.

### One place for Tauri

- Every `@tauri-apps/*` import stays in one folder of the shared layer, `src/shared/desktop`, and dependency-cruiser checks it, as it checks that PowerSync stays in the data layer. This is a new enforced rule, agreed by the user, and `docs/architecture.md` gets a line for it.
- That folder offers a small set of functions named for what the app needs, not for Tauri: save a text file through the save window (answering saved or cancelled), write a text file into Downloads under a free name (answering the name used), choose a folder, write, list and delete files in the backup folder, and run something before the window closes.

### Saving a file

- The shared function that hands over a file becomes the one seam for all three files. It answers whether the file was saved. In the **Web app** it clicks a download link as today and always answers saved. In the **Desktop app** it opens the save window.
- "Back up now" saves the time of the last backup only when the answer is saved. On cancel it puts back the mark that something has changed, as it already does when the download throws, and shows nothing.
- The CSV export does the same: on cancel nothing happens. When the file cannot be written, it says "Could not export." (settled with the user on 2026-12-27).
- The **Safety copy** does not go through the save window. In the **Desktop app** it is written into Downloads, with a number added to the name when it is taken. A failure to write stops the restore through the handling that exists today.
- The message after a restore is "Backup restored. The data from before is in Downloads." only in the **Desktop app** and only when a **Safety copy** was made.

### The automatic backup

- It lives in the backup feature and exists only in the desktop build.
- **When:** ten minutes after the last change, with every change starting the wait again, and before the window closes. It runs only when something changed since the last automatic backup and the app holds data. The watching for changes and the test for an empty app that the reminder uses are used here too.
- **Its own mark:** the automatic backup has its own mark for "changed since the last automatic backup" and its own stored time, apart from the ones of the reminder. A manual **Backup** does not clear the automatic mark.
- **Counting as a backup:** a successful automatic backup also saves the time of the last backup and clears the reminder's mark, as "Back up now" does.
- **The file:** the same text and the same name as a manual **Backup**, `money-tale-<date>.json`, with the date of the device. A file of the same day is replaced.
- **Keeping 30:** after a successful write, of the files in the folder whose whole name fits `money-tale-<date>.json`, the newest 30 by the date in the name stay and the rest are deleted. No other file is touched, and the **Safety copy** name does not fit.
- **The folder:** a **Device setting**, kept where the reminder days are kept and left out of a **Backup**. Until it is set, the folder is `Documents/MoneyTale`. The folder is made when no automatic backup has been written yet; after that, a missing folder is a failure and is not made again.
- **A chosen folder after a restart:** the app must be able to write there again without asking. How Tauri is given that right is for the implementer to choose and to check in the built app.
- **Failure:** one message per start of the app, naming the folder. The marks stay, so the next run tries again. The reminder comes back by its own rule.
- **Settings:** the backup part of the settings shows, in the **Desktop app** only, the folder, a button that opens the folder window, and the time of the last automatic backup.
- **Closing:** the write before closing must finish before the window goes. Whether Cmd+Q passes through the same event as closing the window is to be checked in the built app, and both must write.

### Order of work

- The trial's shell goes in first, as it is.
- Then the build flag and the import rule, then the three files, then the automatic backup.

## Testing Decisions

- A good test here drives the app as the user does (a command, a button, a key) and checks what the user gets: which file was asked for with which name and text, what the settings show, which message appears. It does not check which Tauri function was called with which option.
- **The seam is the folder that holds Tauri.** Tests of the features replace that folder's functions and look at what was handed to them. Nothing above it is replaced. The functions inside it are thin and are tested with Tauri's own mock of its bridge, only for what they add: the saved-or-cancelled answer and the free name in Downloads.
- **The flag** is one constant, so a test sets it to run a feature as the **Desktop app**. Every existing test keeps running as the **Web app**.
- **Pure rules get unit tests:** which files to delete to keep 30, whether a name is a **Backup** name, the free name with a number, and whether an automatic backup is due. Prior art: the tests of the reminder's rule and of the backup file's name and text.
- **The marks and times get tests on real SQLite.** Prior art: the tests of the backup queries in the data layer.
- **The ten minutes and the close** are tested with fake timers where the automatic backup is mounted. Prior art: the tests of the due reminder and of the backup settings.
- **"Back up now", the CSV export and the restore** get desktop cases beside their existing tests: saved, cancelled, failed, and the **Safety copy** message.
- **The Web app is proven unchanged** by the existing tests, the existing e2e tests and `pnpm check`, all untouched. The service worker and offline e2e tests are the check for user story 57.
- **No test drives the Tauri window**, and `pnpm check` gets no Rust step. macOS has no supported way to drive it. What only the built app can show is checked by hand once, by the agent where it can: the save window, the folder window, the files on disk, a chosen folder after a restart of the app, and the write on closing.
- The settings lines of the automatic backup get a story only if they have several visual states, by the rule in `AGENTS.md`.

## Out of Scope

- Signing, notarising and automatic updates. A new version is built by hand.
- Windows and Linux.
- The database as a file on disk opened by the Rust side, with PowerSync's Tauri SDK or otherwise (ADR 0007).
- Finding the cause of the finds that take about a second in the webview.
- A second window, a menu of our own, a tray icon, a global shortcut.
- A button that restores the newest automatic backup.
- The automatic backup in the **Web app**, a password on the file, and photos in the backup.
- Dropping or changing the **Prefix** in the **Desktop app**.
- **Profiles**, sync, the phone apps and the server.
- Scanning on the device.

## Further Notes

- **The trial's numbers** are in ADR 0007. With 20,000 transactions the window opens and restores as fast as Chrome; some finds took about a second and very fast scrolling was rougher. The user accepted this on 2026-12-27 and waived their own hand checks. A restart of the Mac and a start with Wi-Fi off were never checked.
- **Service worker:** its registration already fails quietly inside the window. The flag removes the attempt.
- **`pnpm check` and the build folder:** the Rust build folder is ignored by ESLint and by git. It is about 2 GB.
- **PowerSync warns** that webview storage in Tauri "resets on every new build". The trial saw the opposite with an unchanged bundle identifier. If data is ever lost after a build, that warning is the first thing to look at.
- **Firewall:** the user's firewall held cargo's downloads until it had a rule. A new Rust version may ask again.
- **Later:** if the webview's storage proves too slow or loses data, the next step is a trial of PowerSync's Tauri SDK, which keeps the same JavaScript interface over a file on disk.

## Addendum: profiles

`main` got **Profiles** after this spec was built (PR #65, `.scratch/profiles/`). The points below were settled with the user on 2026-12-27 and go before anything above that they contradict. "A start of the app" above now means a start of the page, which opening a **Profile** and **Exit** both cause.

- **One folder per profile.** The automatic backup of a profile goes into a folder of its own, named after the profile, inside `Documents/MoneyTale` or inside the folder chosen: `Documents/MoneyTale/Main/money-tale-2026-12-27.json`. The newest 30 files are kept per profile. The file names do not change.
- **A taken name.** When a folder of that name is there already at the first automatic backup of a profile, the profile takes `Main 2`, then `Main 3`, and remembers the folder it took. So a new profile never replaces or deletes the files of a deleted or renamed one, nor of an app that lost its data.
- **Rename.** After a rename the next automatic backup takes a new folder by the same rule. The old folder and its files stay.
- **Names.** A `/` in the name of a profile becomes `-` in the name of its folder.
- **A chosen folder.** It is a **Device setting**, so each profile has its own. A new profile starts with `Documents/MoneyTale`. The profile's own folder may be made inside a chosen folder that is there. A chosen folder that is missing is a failure and is not made.
- **Passwords.** The automatic backup of a profile with a password is a **Protected backup** with that password. No readable text of such a profile is ever written, also not into the unfinished file.
- **Exit writes first.** When something changed since the last automatic backup, **Exit** writes one before it leaves. The data is hidden at once, as today, and Exit waits about 5 seconds at most. A backup that is not finished by then stays due and is tried again when the profile is next opened.
- **Closing.** The window closes from every screen, also from the **Profile choice**, after an Exit and after a refresh.
- **Deleting a profile** keeps its automatic backups on disk. In the **Desktop app** the delete dialog says so.
- **Failure.** The message can come once each time a profile is opened.
- **A profile that is not open** gets no automatic backup.
- **Lives of a window** (`CODING_STANDARDS.md`, "Tabs"): the **Desktop app** has one window, so no second tab. A refresh stays in the profile and starts the ten minutes again. Data written by an older build of the **Desktop app** shows as the profile "Main".
