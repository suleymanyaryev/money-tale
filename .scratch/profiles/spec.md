# Profiles

Status: resolved

GitHub issue: #62, with the settled answers in its comment of 2026-12-27. Product rules: the section "Profiles" of `docs/planning/feature-scope.md`, and "Backup, restore and CSV export" for the backup file. Decisions already made: `docs/adr/0006-a-profile-is-its-own-file-and-the-app-stretches-the-password.md` and `docs/adr/0003-version-1-tables-are-shaped-for-sync.md`. Sketches of every screen: `.scratch/profiles/sketches.html`; the chosen ones are A, E, F, J and L. Words in **bold** are defined in `GLOSSARY.md`.

Every point below was settled with the user on 2026-12-27.

## Problem Statement

Anyone who opens the app on my laptop sees all my money data. When I want to try something out, such as a new way of entering or a big restore, I have to do it in my real data. I want wholly separate sets of data on one device, and I want to be able to close the real one with a password so that someone who gets to my laptop cannot read it, also not by looking into the browser's storage.

## Solution

The app keeps several **Profiles** on one device. A new tab opens on the **Profile choice**: a list of the profiles, with the last opened one ready to open. I choose one and work in it as today. A profile has its own wallets, transactions, lists, **Data settings** and **Device settings**; nothing is shared.

A profile can have a password. Its data is then encrypted on the device at all times, and the password is asked when I choose it. A refresh stays in the open profile. **Exit** closes it in every tab and brings back the profile choice.

What I entered before this change shows as a profile named "Main" with no password, with nothing lost.

The **Backup** of a profile with a password is a **Protected backup**: it needs that password to read. Any profile can restore any backup.

## User Stories

### The profile choice

1. As the user, I want a new tab to open on the list of my profiles, so that I choose which data I work in.
2. As the user, I want the last opened profile to have the focus, so that Enter opens it.
3. As the user, I want to move through the list with the arrow keys and open with Enter, so that I need no mouse.
4. As the user, I want a lock beside a profile that has a password, so that I see which ones are protected.
5. As the user, I want the profile choice to have the theme I last used on this device, so that it does not flash a different one.
6. As the user, I want the names of the profiles shown without a password, so that I can tell them apart before I open one.
7. As the user, I want a new tab opened on an address such as a bookmark to land on that address after I choose a profile, so that bookmarks keep working.

### Existing data

8. As the user who already has data, I want it to show as a profile named "Main" with no password, so that the update loses nothing.
9. As the user who already has data, I want "Main" to open with every earlier wallet, transaction and setting, so that nothing has to be restored.
10. As the user, I want to rename and delete "Main" like any other profile, so that it is not special.

### Creating a profile

11. As a new user, I want the app to ask me to create a profile when there is none, so that I can start.
12. As a new user, I want the name of the first profile filled in as "Main" and selected, so that Enter goes on and typing replaces it.
13. As the user, I want a new profile to take only a name, so that a profile for trying things out is made in a moment.
14. As the user, I want an empty name refused, so that every profile can be told apart.
15. As the user, I want a name that another profile already has refused, whatever its capital letters or outer spaces, so that no two rows read the same.
16. As the user, I want to tick "Protect with a password" to get the password fields, so that a profile without a password shows no fields I do not need.
17. As the user, I want to type the password twice, so that a typing mistake does not lock me out.
18. As the user, I want two passwords that differ refused, so that I know the one I set.
19. As the user, I want an empty password refused while the box is ticked, so that "protected" always means a password.
20. As the user, I want a password of any length accepted, so that a short one is my own choice.
21. As the user, I want the warning that a forgotten password loses the data shown before the profile is made, so that I decide knowing it.
22. As the user, I want a new profile to open on the first start question, main currency or a backup to restore, so that it begins like a new app.
23. As the user, I want "Cancel" on the new profile screen when another profile exists, so that I can go back to the list.

### Opening and staying in

24. As the user, I want a profile without a password to open at once, so that there is no extra step.
25. As the user, I want the password asked inside the row of the profile I chose, so that I stay on one screen.
26. As the user, I want a wrong password to open nothing and show a message under the field, so that I can type it again.
27. As the user, I want no limit on tries, so that a few mistakes do not lock me out.
28. As the user, I want Escape to close the password field, so that I can choose another profile.
29. As the user, I want a refresh to come back into the open profile without the password, so that reloading costs nothing.
30. As the user, I want the data of a profile with a password to be unreadable in the browser's storage, also while it is open, so that looking into the storage shows nothing.
31. As the user, I want what I enter in one profile never to show in another, so that trying things out cannot touch my real data.
32. As the user, I want the theme, the sidebar fold, the backup reminder and the other **Device settings** kept per profile, so that each profile is as I left it.

### Tabs

33. As the user, I want a new tab to start at the profile choice, so that an open profile is not handed to every tab.
34. As the user, I want two tabs to have two different profiles open, so that I can compare or copy by hand.
35. As the user, I want two tabs of the same profile to show each other's changes as today, so that nothing changes inside a profile.

### Exit

36. As the user, I want one button that closes the open profile, so that I can lock it at once.
37. As the user, I want **Exit** to close the profile in every tab that has it open, so that no tab is left unlocked.
38. As the user, I want tabs of other profiles untouched by an exit, so that only the profile I meant closes.
39. As the user, I want the password asked again after an exit, also after a refresh, so that exit really locks.
40. As the user, I want **Exit** as the last row of the sidebar with the profile's name, so that I see which profile is open and where to leave it.
41. As the user on the phone, I want **Exit** in the last group of Settings, so that it is reachable without a sidebar.
42. As the user, I want "Exit profile" as a command, so that the keyboard reaches it.
43. As the user, I want the profile choice after an exit to start at the first address, so that the next profile does not open on the last one's page.

### Rename and delete

44. As the user, I want to rename a profile on the profile choice, in its row, so that I can fix a name.
45. As the user, I want the new name to show beside **Exit** at once, also in a tab that has the profile open.
46. As the user, I want to delete a profile on the profile choice after typing its name, so that a slip cannot delete data.
47. As the user, I want rename and delete not to ask for the password, so that a profile with a forgotten password can still be removed.
48. As the user, I want a deleted profile closed in every tab that has it open, so that no tab works on removed data.
49. As the user, I want deleting one profile to leave the others unchanged.
50. As the user, I want the new profile screen after I delete the last profile, so that the app is never stuck.
51. As the user, I want no rename or delete inside an open profile, so that I cannot remove what I am working in.

### Backups

52. As the user, I want the backup of a profile with a password to be unreadable without it, so that the file is as safe as the profile.
53. As the user, I want the **Safety copy** of such a profile protected the same way, with no password question, so that a restore does not leave a readable copy behind.
54. As the user, I want the backup of a profile without a password to stay the readable file of today, so that old and new files are the same.
55. As the user, I want restoring a **Protected backup** to ask for its password, every time, so that the file alone gives nothing.
56. As the user, I want a wrong backup password to change nothing and show a message, so that I can try again.
57. As the user, I want any profile to restore any backup, so that I can move data into a new profile with a password.
58. As the user, I want restored data to be protected, or not, as the profile it is now in, so that the profile decides and not the file.
59. As the user, I want the CSV export to stay readable in every profile, so that other programs can open it.

### Offline

60. As the user, I want every step above to work with the network off, so that the app stays offline-first.

## Implementation Decisions

The work is in three parts, built in this order. Each part works on its own.

### Part 1: profiles without passwords

**The list of profiles**

- One entry in the browser's `localStorage` holds the list: for each profile its id, its name and its file name, and beside the list the id of the last opened profile. Part 2 adds the password data.
- The profile made from earlier data keeps the file `money-tale.db`. A new profile gets a file named after its id. A file name never changes, also not on a rename.
- "No list" and "an empty list" differ. With no list written yet, the app looks for `money-tale.db` in the browser's storage: if it is there, it writes the list with "Main"; if not, it writes nothing and shows the new profile screen. An empty list, after the last profile was deleted, shows the new profile screen and looks for no file.
- Other tabs learn of a change to the list from the browser's storage event.

**One page load, one profile**

- A tab keeps its open profile in `sessionStorage`. The entry point reads it before anything else: with an open profile it loads the app, without one it shows the **Profile choice**.
- The app's code is loaded only once a profile is open, because the database is created when its module loads. The profile choice imports nothing that creates the database.
- The database is created from the open profile's file name. Everything else in the database layer stays as it is: one database per page.
- Choosing or creating a profile writes it to `sessionStorage` and reloads the page at the same address. **Exit** clears it and loads the first address.
- A profile in `sessionStorage` that is no longer in the list is treated as no open profile.

**Exit and messages between tabs**

- **Exit** tells the other tabs which profile was closed. A tab with that profile open clears its own `sessionStorage` and loads the first address. Other tabs do nothing.
- The message that follows a restore names its profile too, so that only tabs of that profile reload.
- **Exit** asks for no confirmation. The text of the **Quick line** is already kept as a **Device setting**.

**The profile choice** (sketch A)

- One list. Each row has the name, a lock when the profile has a password, and a "⋯" button with Rename and Delete.
- The last opened profile has the focus. Arrow keys move, Enter opens.
- "New profile" is under the list.
- It uses the theme copy that the page already reads before the first paint.

**New profile** (sketch E)

- A name field and the box "Protect with a password". In part 1 the box is not there yet.
- With no profile on the device, the name holds "Main", selected, and there is no "Cancel".
- Messages: "Give the profile a name" for an empty name, "There is already a profile with this name" for a taken one. Names are compared trimmed and without regard to capital letters. The name is saved trimmed.

**Rename and delete** (sketch F)

- Rename turns the name in the row into a field. Enter saves, Escape leaves it. The same two name messages apply.
- Delete opens a dialog that asks to type the profile's name. "Delete" stays disabled until the field reads exactly the name.
- Deleting first makes every tab exit the profile, then removes the profile's three files from the browser's storage, then removes it from the list. The files can be removed only when no tab holds them, so the removal waits for the other tabs and tries again.
- The focus then moves to the next row.

**Exit in the app** (sketches J and L)

- Desktop: the last row of the sidebar, under a line, reads "Exit" and the profile's name. Folded, it is one icon with the name in its title.
- Phone: a last group "Profile" on the Settings page, with the name and an "Exit" button.
- A command "Exit profile" in the palette.
- An open tab shows a renamed profile's new name at once.

**Where the code goes**

- A new feature, `profiles`, holds the profile choice, the new profile screen, rename, delete, exit and the pure rules about names and the list.
- What the database layer and the feature both need, the tab's open profile, sits below both, in the shared code.
- Looking for and removing a profile's files in the browser's storage belongs to the database layer, the only place that knows how the database is stored.

### Part 2: passwords

**The key** (see ADR 0006)

- The app stretches the password with WebCrypto: PBKDF2 with SHA-256, 600,000 rounds, a random salt of 16 bytes per profile, into a key of 256 bits.
- The list keeps, for a profile with a password, the salt, a version of the way the key is made, and a check value: the SHA-256 of the key. A profile without a password has none of these.
- Choosing such a profile stretches the typed password and compares the check value. Only on a match does the page reload into the profile. The database is never opened with a wrong key.
- The key, as text, is the database's encryption key. The tab keeps it in `sessionStorage` beside the open profile.
- The way the key is made never changes for an existing profile. A later way needs a new version, with the old one kept for reading.
- The code that stretches, checks, encrypts and decrypts is shared code: both the `profiles` feature and the backup feature use it.

**The database**

- With a key, the database opens with the installed encryption option. The storage mode stays the same.
- `money-tale.db` is never given a key.
- The encrypted SQLite build goes into the offline cache. Today the build's cache list leaves it out.

**The screens**

- New profile: ticking "Protect with a password" shows "Password", "Password again" and the warning "A forgotten password loses the data. There is no way back in except a backup." Messages: "The passwords differ" under the second field, "Type a password, or untick the box" under the first.
- Profile choice: Enter on a row with a lock opens a password field in the row, with the focus in it. A wrong password shows "Wrong password. Nothing was opened." under the field, which keeps the focus with its text selected. Escape closes the field.
- The password fields are ordinary password fields. Whether the browser saves the password is left to the browser.

### Part 3: protected backups

- A **Protected backup** is a JSON file with a format name of its own, a version, the salt, the value AES-GCM needs for one encryption, and the readable backup's text encrypted with AES-GCM. The file name is the same as today.
- A profile with a password makes it with its own salt and key, so "Back up now" and the **Safety copy** ask nothing.
- Reading a chosen file: a file with the protected format name asks "Password of this backup" in the restore dialog, stretches the typed password with the file's salt and decrypts. A failed decryption shows "Wrong password" and changes nothing. What comes out goes through the same check and summary as a readable backup.
- This holds on the first start screen as well as in Settings.
- A profile without a password makes the readable file of today, byte for byte.
- The restore itself does not change: it replaces the tables of the open profile's database, so the data ends up protected as that profile is.
- The CSV export does not change.

## Testing Decisions

A good test checks what the user can rely on: this profile opens with this data, this password opens nothing, this file shows no name. It does not check how the list is stored or how the screens are split.

The seams, agreed with the user:

1. **The real browser (the seam that carries the feature).** Chrome and WebKit, with the project's own Playwright tests. Prior art: the backup and restore test and the first start test. Almost every rule is about tabs, reloads, the browser's storage and offline, which only a browser has. One test per acceptance criterion of issue #62, as the scenario settled with the user:
   - a browser that holds `money-tale.db` from the version before shows "Main", and opening it shows the earlier wallets and transactions
   - a browser with no data shows the new profile screen with "Main" filled in, and refuses an emptied name
   - a new profile opens on the first start question, and its wallet does not show in another profile
   - two passwords that differ are refused, with the warning already on screen
   - a wrong password shows the message and opens nothing; the right one opens
   - with a profile that has a password open, its file read from the browser's storage holds neither a wallet's name, a note, nor the SQLite header
   - a refresh comes back into the same profile and page with no question
   - a new tab shows the profile choice, opens another profile, and neither tab shows the other's transaction
   - **Exit** in one tab shows the profile choice there and in a second tab of the same profile, and leaves a tab of another profile alone
   - after **Exit**, a refresh shows the profile choice and choosing the profile asks for the password
   - a rename shows in the row and beside **Exit**; a taken name is refused
   - a delete needs the exact name, closes the profile in another tab, removes the row and leaves the other profiles' data
   - a backup from a profile with a password holds no wallet name; restoring it asks for the password, refuses a wrong one and restores with the right one
   - a backup from a profile without a password is the JSON of today
   - with the network off: create a profile with a password, open it, add a transaction, refresh, exit, open again
2. **Pure functions.** Prior art: the backup's file check. No setup.
   - the name: empty, only spaces, taken with other capitals, taken with outer spaces, its own name on a rename
   - the list: add, rename, remove, the last opened, "Main" from earlier data, no list against an empty list
   - the new profile form: each message
   - the delete confirmation: exact, wrong capitals, a part of the name
3. **The key and the protected file (unit tests on WebCrypto).** New in this repo.
   - the same password and salt give the same key; another salt gives another key
   - the check value accepts the right password and refuses a wrong one
   - a protected file opens with its password and gives back the same text; a wrong password and a changed file are refused
   - a readable backup is recognised as not protected
4. **Rendered components, with the list and the key replaced.** Prior art: the restore dialog test. The profile choice by keyboard; the password row with its message, Enter and Escape; the new profile screen with and without the box; the delete dialog; the password question in the restore dialog.

Opening an encrypted database is tested only in the browser: the SQLite that the unit tests run on has no cipher. The existing database tests and their database mock do not change.

Existing tests that change:

- The end-to-end helper that answers the first start question creates a profile first.
- The end-to-end tests that open a second tab open the same profile there.
- The speed test reads the profile's file name from the list; it names `money-tale.db` today. No encrypted run is added: a run of 20,000 rows showed no cost.

Stories: the profile choice (resting, password asked, wrong password, rename, one profile, a long name), the new profile screen (first profile, box unticked, box ticked, each message), the delete dialog.

Looking by hand, by an agent: the globally installed `playwright-cli` is for looking, not for tests. After a screen is built, the agent opens the built app with it, in a browser profile that keeps its storage, and checks what the committed tests cannot say: that the screen looks like its sketch in light and dark, what `localStorage` and `sessionStorage` hold after each step, and how two tabs behave. Nothing it does is committed.

Hands-on, by the user: the scenarios of parts 2 and 3 once in real Safari on the Mac. The check that led to this design ran in Chrome and in Playwright's WebKit only.

## Out of Scope

- Adding, changing or removing a password on an existing profile. The way to protect existing data is: create a profile with a password, restore a backup into it, delete the old profile.
- Unlocking with a passkey, and locking after some idle minutes.
- Locking for sure when the last tab of a profile closes. A tab that the browser reopens or duplicates may come back unlocked.
- Getting back into a profile with a forgotten password.
- A limit or a delay on password tries.
- A password on the backup of a profile that has none.
- Moving or copying data between profiles other than by backup and restore.
- Sync. A profile is paired on its own; whether the other device needs the password is decided in #38.
- Hiding the names of the profiles.
- An update prompt on the profile choice. It shows inside an open profile, as today.

## Further Notes

- The check that led to this design, on the installed PowerSync in Chrome and Playwright's WebKit, is in the comment on issue #62: encryption works with the app's storage mode, two files run side by side, each tab needs the key, and a wrong key fails only after two seconds, with a message that differs per browser.
- The cipher writes an all-zero salt into every file. This is why the app stretches the password itself.
- A failed open of the database leaves a dead worker and a temporary folder behind. The check value keeps that from happening on a wrong password.
- While a profile with a password is open, its key is in the tab's `sessionStorage`, and the browser may write that to disk. The user accepted this.
- A browser that opened the earlier version once and never answered the first start question also holds `money-tale.db`. It shows "Main", which opens on the first start question.
- Left for later on GitHub: search words in the address of a profile with a password (#66), and the run in real Safari (#67).
