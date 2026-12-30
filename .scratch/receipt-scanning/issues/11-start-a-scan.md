# 11: Start a scan

**What to build:** On the Transactions page I run "Scan a receipt" (`prefix f`), choose one image file, and see the scan run with the seconds passed and "Stop". When the reply has passed the check, the proposal of ticket 06 shows. A scan that fails says why and offers "Scan again". With no ready endpoint the command tells me so and takes me to Settings.

The app leaves a command that is not usable out of the palette and stops its key, so the command cannot "say why" by being not usable. It stays usable and shows a message instead. `prefix s` is "Go to Settings" on every page, so the key is `prefix f`.

Here the photo is not shown and the list of days stays (ticket 14); several files and HEIC are tickets 17 and 15.

Spec: `../spec.md` (user stories 29 to 31, 35, 37 to 39 and 41 to 44; The proposal; Keys and commands; Testing Decisions 4). Read `CODING_STANDARDS.md` ("Tabs", "Keys") and `docs/architecture.md` ("Requests") first. The look is variant C of the prototype (branch `prototype/receipt-scanning`, `/?variant=C`).

**Blocked by:** 03, 06, 07

**Status:** resolved

- [x] "Scan a receipt" has the key `prefix f` on the Transactions page. `prefix s` stays "Go to Settings". The ticket's answer says so
- [x] It is usable when an active wallet exists, as "Receipt: start" is. With no ready endpoint it opens no file chooser: it shows the message "No scanning endpoint is set." with the action "Open Settings" (`showMessage` with an action and a label), which goes to Settings. With a ready endpoint it opens the file chooser
- [x] The file chooser is made as the one for a backup file is (a new hidden field in the page each time), with `accept="image/*"` and `multiple`. This ticket scans the first chosen file. Run from another page, the command goes to the Transactions page first
- [x] Starting a scan shows the add pane as "Add transactions" does: the selection and the chosen transaction are dropped
- [x] A scan closes the open receipt first, as "Receipt: close" does, so it also closes in the other tabs of the profile
- [x] The reader gets my items, products and shops by name, and my categories as they are typed in a cell: only active ones, without Transfer, Debt and Correction, and one whose name another shares as its path
- [x] The running scan shows the seconds passed and "Stop"; Stop ends the request and leaves nothing, without a question
- [x] A failed scan shows the reader's sentence with "Scan again" and "Remove", and the receipt can be typed by hand
- [x] The proposal shows when the whole reply has passed the check, with the cursor on the item of the first row
- [x] "Stop" and "Scan again" are buttons, and are listed in the dialog of the keys with `onlyListed` and `useButtonCommand`
- [x] Going to another page keeps a running scan; its proposal shows when I come back
- [x] A running scan counts for the "Leave this page?" question of ticket 10, and a restore or an exit in another tab also ends its request
- [x] A scan started with one endpoint finishes with it when Settings changes meanwhile
- [x] The `scanning` feature's `index.ts` gains what this ticket needs, and nothing more
- [x] Page tests replace the reader and the database functions and go through the scan by keyboard: the command with no endpoint, with no wallet, the running state with Stop, a failure with "Scan again", the proposal
- [x] Stories for the running scan and the failed scan; they follow variant C of the prototype, and pictures in both themes were looked at

## Answer

"Scan a receipt" is `prefix f` on the Transactions page. `prefix s` stays "Go to Settings".

- `scanReceipt({ endpoint, files, names, stop })` is what `scanning` gives: it makes the photos ready and reads them through `scanningFetch`. A file that is no photo fails with "The file could not be opened as a photo."
- `utils/run-scan.ts` has `startScan({ files, endpoint, top })`, `stopScan` and `removeFailedScan`. A scan is over when its object is no longer the one in `useScan`, whoever took it out: that aborts the request, and a late reading is dropped. Every state in `stores/scan.ts` keeps `files`.
- `readScanLists` (`src/db/proposals.ts`) reads the lists once, at the start for the names and again when the reading comes, as no page may be open then.
- `hooks/use-ready-endpoint.ts` hands the endpoint on or shows "No scanning endpoint is set.". It is undefined until the database has answered, and the command is not usable until then.
- `running-scan.tsx` is in the place of the add pane, as in variant C. `failed-scan.tsx` is a card over the top row or the slip, so the receipt can be typed under it.

Choices:

- **The keyboard.** The proposal takes the cursor, and a failure moves it to "Scan again", only when the keyboard is in the add pane or on nothing there. In the list, the search line, the details, a dialog or on another page it stays, and the add pane starts on the first item when the user comes to it.
- While a scan runs, the add pane commands that enter by hand or change the open receipt are not usable, as while a proposal is open. "Empty row", "Repeat the last row" and the date steps have nothing to work on either. After a failure all of them work.
- "Stop" is `prefix z` and "Scan again" `prefix g`, both in the add pane. "Remove" has no key.
- "Scan again" takes the endpoint, the date and the wallet as they are then, so a changed endpoint can be tried.
- The seconds show as `0:48`, without the "of 3:00" of the prototype.
- When the database cannot be read, the scan fails with "The app could not read its own data for the scan." This sentence is new.
- The scan stays running until the matches of ticket 12 are read and the proposal shows. Stop in that moment opens nothing.

Deviations:

- "Scan a receipt" is not usable while a scan runs or a proposal is open, though the criterion asks only for a wallet: a second scan would drop the first one, with the user's fixes. Ticket 17 adds to the queue there and takes this away.
- With no ready endpoint, the command does not go to the Transactions page first: the message shows where the user is.
- The question before leaving is ticket 10's, and follows the store. Tests cover it with a scan started here: it is there while the scan runs, gone after Stop, and `dropUnsavedWork` ends the request without it. A real restore or exit in another tab was not tried.

Changed outside the ticket: a `Pane` that goes away no longer moves the keyboard to pane 1 when it is in a dialog (`forgetPane`), which took it out of an open palette. The turning ring is `shared/ui/spinner.tsx` now, and Settings uses it.

The flow was also run by a script that is not kept, on the built app in Chrome and WebKit with a faked endpoint: a file that is no photo, a receipt typed under the failure, a real image drawn and sent as JPEG, Stop, the palette open when the reply comes, "Scan again" after no answer, and the proposal.
