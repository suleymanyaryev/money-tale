# 14: The photo beside the grid

**What to build:** From the moment I choose a file, its photo stands in the place of the list of days, at full height, while the scan runs and while I check the proposal. I scroll and zoom it by keyboard and by pointer. Below the desktop width the photo and the grid are two tabs. When the proposal is accepted or discarded, or the scan is stopped, the photo is gone and the list of days is back.

Spec: `../spec.md` (user stories 36, 68, 69 and 79; The look, "The scan"; Making a photo ready). The look is variant C of the prototype (branch `prototype/receipt-scanning`, `/?variant=C`), without the lit line and without the photo following the selected row.

**Blocked by:** 06, 11

**Status:** resolved

- [x] The photo shows as soon as the file is chosen, before the reply arrives
- [x] A receipt with several photos shows them one under the other, each with "1 of 2". Until ticket 17 only a story has two
- [x] Zoom in, zoom out and scrolling work by keyboard from the photo's pane and by pointer; the keys are shown as the app shows key hints
- [x] The photo is pane 1 under the name `photo`, not `list`: `prefix 1` reaches it and `prefix 2` comes back to the grid; Tab stays inside each pane
- [x] Below the desktop width the photo and the grid are two tabs, and the tab with the grid shows first when the proposal arrives
- [x] On a phone the two tabs stand inside the add pane's place; Back goes to the list of days as today and keeps the proposal
- [x] After accepting, discarding, Stop or "Remove" the photo is not on the page and its bytes are let go. The list of days shows again: after Accept at the accepted receipt, otherwise where it was scrolled
- [x] The photo is written to no storage: not the database, not the browser's storage, not a file
- [x] While the photo covers the list, the commands of the list in the table below are not usable, by `usable`, so the palette leaves them out too. A search that was on stays in the address and shows again after
- [x] Stories for the photo view (one photo, two photos, zoomed); pictures in both themes and at the phone width were looked at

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

## Answer

All in `src/features/transactions`:

- `components/photo-pane.tsx`: `PhotoPane({ files, usable, open, className })`, pane 1 with the name `photo`. `components/receipt-photo.tsx` is the one place that shows a file: it asks `showablePhoto` of ticket 15, and makes and revokes the object URL.
- `components/list-place.tsx`: pane 1 at the desktop width, the list or the photo. While the store holds a scan, also a failed one, the list is not mounted. `hooks/use-list-covered.ts` says so to the commands.
- `components/entering-place.tsx`: below the desktop width it also holds the photo and, once there are rows, `photo-tabs.tsx`. Which tab is open is `photoOpen` in `stores/list.ts`. The hidden tab stays mounted, with what is typed in it.
- `placeBeforeScan` in `stores/list.ts` is the month and the scroll of the list, noted when the photo takes its place. `dropScan` gives the month back, and `useListScroll` the scroll. Accept, and a line typed by hand under a failure, forget it, so the list goes to what was entered.
- Keys: `prefix +` (also `=`, the same key without Shift) and `prefix -` zoom from 100% to 300% around the middle of what shows. The arrows, J and K scroll. "Stop" and "Scan again" work from the photo too.

Choices that the ticket leaves open:

- The photo also stands beside a failed scan until "Remove", as the receipt can be typed from it.
- Below the desktop width a running scan shows the photo and the bar with Stop together, without tabs, since there are no rows yet. The tabs come with the proposal or the failure, on "Rows".
- A reply leaves the keyboard in the photo at the desktop width. Below it the rows take the photo's place, so they take the keyboard too.
- Accept and Discard are not usable on the tab of the photo.
- With a search on, the list stays where it was after Accept too, as it does behind a typed line.
- The arrows are handled by the app, as they did not scroll the photo in Playwright's WebKit.
- The empty 14 pixels under the list, the place of the undo message, are gone while no message shows, so that the photo has the full height.

Known: a HEIC whose decoder did not load keeps "This photo cannot be shown here." after "Scan again" on the same receipt.

Also run by a script that is not kept, on the built app in Chrome and Playwright's WebKit with a faked endpoint and a drawn receipt: the photo before the reply, the same scroll after Stop and Discard, zoom and scroll by keyboard, the tabs at 390 pixels, Back, and Accept with the receipt in view. Pictures in both themes and at the phone width were looked at. Not tried: Firefox, Safari itself, a real phone and the desktop app.
