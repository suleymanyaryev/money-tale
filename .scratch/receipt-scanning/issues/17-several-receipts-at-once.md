# 17: Several receipts at once

**What to build:** I choose several files. A dialog lists them and asks nothing more than whether "These are one long receipt"; by default each file is one receipt. At most three scans run at once and the rest wait. Above the photo a rail shows each receipt as a small picture that is waiting, running, ready or failed with its reason. One proposal shows at a time; after I accept or discard it, the next ready one shows. A failed receipt has "Scan again" and "Remove".

Spec: `../spec.md` (user stories 33, 34, 40 and 83 to 85; The proposal, the queue). The look is variant C of the prototype (the state `queue`).

**Blocked by:** 10, 11, 14 (the rail stands above the photo; the next proposal follows Accept)

**Status:** ready-for-agent

- [ ] With one chosen file no dialog shows and the scan starts, as in ticket 11
- [ ] With several, the dialog lists the file names, "These are one long receipt" is off, and Enter starts. Escape closes the dialog and starts nothing
- [ ] As one long receipt, all files are one request, in the order of their file names with numbers read as numbers (`2` before `10`)
- [ ] As single receipts, each file is one request, and never more than three run at the same time
- [ ] The rail shows every receipt with its state; a failed one shows its sentence
- [ ] The first ready proposal shows; the others wait, also the ones that became ready earlier than the shown one was accepted
- [ ] While a proposal shows, a receipt that fails or becomes ready changes only its picture in the rail; the keyboard and the shown proposal stay
- [ ] After accepting or discarding, the next ready proposal shows with the cursor on its first row; when none is ready but one runs, the running state shows
- [ ] "Scan again" on a failed receipt reads the same photos again; "Remove" drops it
- [ ] Stop on a running receipt removes that one only
- [ ] Choosing more files while the queue is not empty adds them to it, closes nothing and keeps the shown proposal
- [ ] When the last receipt is accepted, discarded or removed, the rail is gone and the page is as before a scan
- [ ] The question before a refresh or a close holds while a receipt of the queue runs, waits or is ready. A queue with only failed receipts does not ask
- [ ] The receipts of the queue use the endpoint as it was when each started
- [ ] Page tests cover four files with three running and one waiting, the next proposal after Accept, a failure in the middle, and a long receipt; stories for the rail in each state; pictures in both themes were looked at
