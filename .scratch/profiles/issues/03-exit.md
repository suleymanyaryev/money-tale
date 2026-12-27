# 03: Exit

**What to build:** **Exit** closes the open **Profile** and shows the **Profile choice**, in every tab that has this profile open. It is the last row of the sidebar with the profile's name, the last group of Settings on the phone, and a command.

Spec: `../spec.md` (Part 1: Exit and messages between tabs; Exit in the app; user stories 36 to 38, 40 to 43). Sketches: `../sketches.html`, J and L.

Until this ticket, the only way back to the profile choice is a new tab.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The sidebar's last row, under a line, reads "Exit" and the open profile's name. Folded, it is one icon with the name in its title
- [ ] On the phone, the Settings page ends with a group "Profile" that shows the name and an "Exit" button
- [ ] "Exit profile" is in the command palette
- [ ] Exit asks nothing, clears the tab's open profile and shows the profile choice at the first address, whatever page was open
- [ ] A second tab with the same profile open shows the profile choice too, without a click there
- [ ] A tab with another profile open stays as it is
- [ ] After an exit, a refresh shows the profile choice
- [ ] After a restore in one profile, only the tabs of that profile reload. Today the message after a restore reaches every tab of the app
- [ ] Text left in the **Quick line** is there again when the profile is opened next
- [ ] Stories for the sidebar's exit row, unfolded and folded, with a short and a long name
- [ ] An end-to-end test with three tabs: two of one profile and one of another; exit in the first closes the second and leaves the third
