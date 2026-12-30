# 17: Several receipts at once

**What to build:** I choose several files. A dialog lists them and asks nothing more than whether "These are one long receipt"; by default each file is one receipt. At most three scans run at once and the rest wait. Above the photo a rail shows each receipt as a small picture that is waiting, running, ready or failed with its reason. One proposal shows at a time; after I accept or discard it, the next ready one shows. A failed receipt has "Scan again" and "Remove".

Spec: `../spec.md` (user stories 33, 34, 40 and 83 to 85; The proposal, the queue). The look is variant C of the prototype (the state `queue`).

**Blocked by:** 10, 11, 14 (the rail stands above the photo; the next proposal follows Accept)

**Status:** resolved

- [x] With one chosen file no dialog shows and the scan starts, as in ticket 11
- [x] With several, the dialog lists the file names, "These are one long receipt" is off, and Enter starts. Escape closes the dialog and starts nothing
- [x] As one long receipt, all files are one request, in the order of their file names with numbers read as numbers (`2` before `10`)
- [x] As single receipts, each file is one request, and never more than three run at the same time
- [x] The rail shows every receipt with its state; a failed one shows its sentence
- [x] The first ready proposal shows; the others wait, also the ones that became ready earlier than the shown one was accepted
- [x] While a proposal shows, a receipt that fails or becomes ready changes only its picture in the rail; the keyboard and the shown proposal stay
- [x] After accepting or discarding, the next ready proposal shows with the cursor on its first row; when none is ready but one runs, the running state shows
- [x] "Scan again" on a failed receipt reads the same photos again; "Remove" drops it
- [x] Stop on a running receipt removes that one only
- [x] Choosing more files while the queue is not empty adds them to it, closes nothing and keeps the shown proposal
- [x] When the last receipt is accepted, discarded or removed, the rail is gone and the page is as before a scan
- [x] The question before a refresh or a close holds while a receipt of the queue runs, waits or is ready. A queue with only failed receipts does not ask
- [x] The receipts of the queue use the endpoint as it was when each started
- [x] Page tests cover four files with three running and one waiting, the next proposal after Accept, a failure in the middle, and a long receipt; stories for the rail in each state; pictures in both themes were looked at

## Answer

All in `src/features/transactions`. `stores/scan.ts` holds `queue` in the place of the single `scan`. Its states are `waiting`, `running`, `ready` (read, waits for its turn), `open` (its proposal shows, at most one) and `failed`.

- `utils/run-scan.ts`: `scanReceipts(receipts, top)`, `scanAgain`, `stopScan(id)`. It starts up to three and reads the saved endpoint as each one starts.
- `utils/show-proposal.ts`: `showNextProposal(goneId?)` opens the first ready one. Accept and Discard give it the one that is over, which shows until the next one has its rows.
- `utils/scan-queue.ts`: `putScan`, `removeScan`, and `dropScans` (was `dropScan`), which a restore and an exit call.
- `components/files-dialog.tsx` is the question, `scan-rail.tsx` the rail with `rail-picture.tsx` and `failed-receipt.tsx`.

**Rows are built when the receipt's turn comes**, from the lists and the printed texts as they are then, and not when its reading comes. So with two receipts of the same new shop and item, the first Accept makes both names, and the second one shows them as known, with the match and the category of the first and no mark. A name still being made in the header is waited for on Discard, or it would come into the header of the next proposal.

Choices that the ticket leaves open:

- The rail shows from two receipts on. A single one looks as in ticket 11, also the last one left of several.
- The files are put in the order of their names in both cases, so the list in the dialog is the order of the rail and of the photos.
- With no proposal open, the first running receipt shows, and Stop is about that one. A waiting receipt, or one that runs behind a proposal, has no Stop of its own.
- Once all have failed, the add pane also says the failure of the first one, with its name, so that it is read on a phone too and "Scan again" keeps its key. The buttons in the rail have no key.
- "Scan again" and "Remove" in the rail leave the keyboard in the photo.
- The rail grows to at most 18rem or 40% of the window, and then scrolls.
- An accepted receipt stays the open one behind the next proposal, and shows again if that one is discarded. When the next one is accepted, it is among the closed receipts of the add pane.
- A receipt that waited while the endpoint was cleared fails with "No scanning endpoint is set."
- `PhotoPane` has no `key` per receipt, as that would take the keyboard out of it. It takes `receiptId`, and starts another receipt at the top and unzoomed.

Deviation: with only failed receipts in the queue, choosing more files, or "Scan again", closes an open receipt, as the start of a scan does in ticket 11. The receipt can be typed by hand there, and the proposal needs its place. "Closes nothing" holds while a receipt runs, waits or is ready.

Also run by a script that is not kept, on the built app in Chrome and Playwright's WebKit with a real database and faked replies: four files, a failure in the middle, Accept, Discard, removing the last ones, a long receipt by Enter in the checkbox, and more files at 390 pixels. Pictures of the rail and the dialog were looked at in both themes. Not tried: Firefox, Safari itself, a real phone and the desktop app.
