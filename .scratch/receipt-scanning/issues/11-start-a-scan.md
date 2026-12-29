# 11: Start a scan

**What to build:** On the Transactions page I run "Scan a receipt" (`prefix f`), choose one image file, and see the scan run with the seconds passed and "Stop". When the reply has passed the check, the proposal of ticket 06 shows. A scan that fails says why and offers "Scan again". With no ready endpoint the command tells me so and takes me to Settings.

The app leaves a command that is not usable out of the palette and stops its key, so the command cannot "say why" by being not usable. It stays usable and shows a message instead. `prefix s` is "Go to Settings" on every page, so the key is `prefix f`.

Here the photo is not shown and the list of days stays (ticket 14); several files and HEIC are tickets 17 and 15.

Spec: `../spec.md` (user stories 29 to 31, 35, 37 to 39 and 41 to 44; The proposal; Keys and commands; Testing Decisions 4). Read `CODING_STANDARDS.md` ("Tabs", "Keys") and `docs/architecture.md` ("Requests") first. The look is variant C of the prototype (branch `prototype/receipt-scanning`, `/?variant=C`).

**Blocked by:** 03, 06, 07

**Status:** ready-for-agent

- [ ] "Scan a receipt" has the key `prefix f` on the Transactions page. `prefix s` stays "Go to Settings". The ticket's answer says so
- [ ] It is usable when an active wallet exists, as "Receipt: start" is. With no ready endpoint it opens no file chooser: it shows the message "No scanning endpoint is set." with the action "Open Settings" (`showMessage` with an action and a label), which goes to Settings. With a ready endpoint it opens the file chooser
- [ ] The file chooser is made as the one for a backup file is (a new hidden field in the page each time), with `accept="image/*"` and `multiple`. This ticket scans the first chosen file. Run from another page, the command goes to the Transactions page first
- [ ] Starting a scan shows the add pane as "Add transactions" does: the selection and the chosen transaction are dropped
- [ ] A scan closes the open receipt first, as "Receipt: close" does, so it also closes in the other tabs of the profile
- [ ] The reader gets my items, products and shops by name, and my categories as they are typed in a cell: only active ones, without Transfer, Debt and Correction, and one whose name another shares as its path
- [ ] The running scan shows the seconds passed and "Stop"; Stop ends the request and leaves nothing, without a question
- [ ] A failed scan shows the reader's sentence with "Scan again" and "Remove", and the receipt can be typed by hand
- [ ] The proposal shows when the whole reply has passed the check, with the cursor on the item of the first row
- [ ] "Stop" and "Scan again" are buttons, and are listed in the dialog of the keys with `onlyListed` and `useButtonCommand`
- [ ] Going to another page keeps a running scan; its proposal shows when I come back
- [ ] A running scan counts for the "Leave this page?" question of ticket 10, and a restore or an exit in another tab also ends its request
- [ ] A scan started with one endpoint finishes with it when Settings changes meanwhile
- [ ] The `scanning` feature's `index.ts` gains what this ticket needs, and nothing more
- [ ] Page tests replace the reader and the database functions and go through the scan by keyboard: the command with no endpoint, with no wallet, the running state with Stop, a failure with "Scan again", the proposal
- [ ] Stories for the running scan and the failed scan; they follow variant C of the prototype, and pictures in both themes were looked at
