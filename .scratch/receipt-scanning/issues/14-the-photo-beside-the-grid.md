# 14: The photo beside the grid

**What to build:** From the moment I choose a file, its photo stands in the place of the list of days, at full height, while the scan runs and while I check the proposal. I scroll and zoom it by keyboard and by pointer. Below the desktop width the photo and the grid are two tabs. When the proposal is accepted or discarded, or the scan is stopped, the photo is gone and the list of days is back.

Spec: `../spec.md` (user stories 36, 68, 69 and 79; The look, "The scan"; Making a photo ready). The look is variant C of the prototype (branch `prototype/receipt-scanning`, `/?variant=C`), without the lit line and without the photo following the selected row.

**Blocked by:** 06, 11

**Status:** ready-for-agent

- [ ] The photo shows as soon as the file is chosen, before the reply arrives
- [ ] A receipt with several photos shows them one under the other, each with "1 of 2". Until ticket 17 only a story has two
- [ ] Zoom in, zoom out and scrolling work by keyboard from the photo's pane and by pointer; the keys are shown as the app shows key hints
- [ ] The photo is pane 1 under the name `photo`, not `list`: `prefix 1` reaches it and `prefix 2` comes back to the grid; Tab stays inside each pane
- [ ] Below the desktop width the photo and the grid are two tabs, and the tab with the grid shows first when the proposal arrives
- [ ] On a phone the two tabs stand inside the add pane's place; Back goes to the list of days as today and keeps the proposal
- [ ] After accepting, discarding, Stop or "Remove" the photo is not on the page and its bytes are let go. The list of days shows again: after Accept at the accepted receipt, otherwise where it was scrolled
- [ ] The photo is written to no storage: not the database, not the browser's storage, not a file
- [ ] While the photo covers the list, the commands of the list in the table below are not usable, by `usable`, so the palette leaves them out too. A search that was on stays in the address and shows again after
- [ ] Stories for the photo view (one photo, two photos, zoomed); pictures in both themes and at the phone width were looked at

The commands of the list while the photo covers it:

| Command | Key | While the photo covers the list |
|---|---|---|
| Search, advanced search, to finish | `prefix /`, `\`, `q` | not usable |
| Export the matches | `prefix y` | not usable (it works only in the pane `list`) |
| The wallet of the list | `prefix v` | not usable |
| Previous month, next month | `prefix [`, `]` | not usable |
| Select all; change, delete and clear the selection | `prefix a`, `e`, `x`, `z` | not usable |
| Open the details, delete the transaction | none, `prefix x` | not usable: nothing is chosen |
| The keys of the list | `j`, `k`, `x`, Enter and the others | the list is not drawn, so they are not there |
