# 03: Exit

**What to build:** **Exit** closes the open **Profile** and shows the **Profile choice**, in every tab that has this profile open. It is the last row of the sidebar with the profile's name, the last group of Settings on the phone, and a command.

Spec: `../spec.md` (Part 1: Exit and messages between tabs; Exit in the app; user stories 36 to 38, 40 to 43). Sketches: `../sketches.html`, J and L.

Until this ticket, the only way back to the profile choice is a new tab.

**Blocked by:** 02

**Status:** resolved

- [x] The sidebar's last row, under a line, reads "Exit" and the open profile's name. Folded, it is one icon with the name in its title
- [x] On the phone, the Settings page ends with a group "Profile" that shows the name and an "Exit" button
- [x] "Exit profile" is in the command palette
- [x] Exit asks nothing, clears the tab's open profile and shows the profile choice at the first address, whatever page was open
- [x] A second tab with the same profile open shows the profile choice too, without a click there
- [x] A tab with another profile open stays as it is
- [x] After an exit, a refresh shows the profile choice
- [x] After a restore in one profile, only the tabs of that profile reload. Today the message after a restore reaches every tab of the app
- [x] Text left in the **Quick line** is there again when the profile is opened next
- [x] Stories for the sidebar's exit row, unfolded and folded, with a short and a long name
- [x] An end-to-end test with three tabs: two of one profile and one of another; exit in the first closes the second and leaves the third

## Answer

- `src/features/profiles/utils/exit-profile.ts` holds Exit. `exitProfile()` leaves in this tab and tells the others; `tellTabsToExit(id)` only tells the others, and works in a tab with no profile open (for ticket 05).
- A leaving tab is blanked and drops its profile and key at once, then waits for the writes still in line, 5 seconds at most. Without the wait, text typed into the quick line right before Exit was lost in every run. `database.ts` says how to wait in `shared/profile/pending-writes.ts`, as Exit may not import the database.
- Back after an exit brought the whole app back, data on screen, out of the browser's back/forward cache. A page that comes back starts over if it has left, or if the profile it was put away with is no longer open in the tab; one whose profile is still open stays as it is. The end-to-end test server can leave out `no-store` for this, which would hide it.
- `useProfileName()` reads the name from the list and follows a rename from another tab.
- The message after a restore is the profile's id.
- There is no Exit on the first start question or on "Your data could not be opened", as neither has the sidebar or Settings. A new tab leads to the profile choice.
- A tab that the browser has put to sleep or dropped from memory may miss the message. The exit stamp of ticket 06 keeps it from coming back open.
