# Receipt scanning: notes of the discussions

These are the notes that `spec.md` was written from. Where the two differ, the spec holds.

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/12. The plan is `docs/milestones/12-receipt-scanning.md` and the rules are "Receipt scanning" in `docs/planning/feature-scope.md`. This file holds what the discussion of 2026-12-28 settled about how the reader of milestone 12.1 is called. Nothing here has been built or tried yet. The settled points were written into the docs the same day (see "Where it stands in the docs"). What is not settled is under "Yet to settle" and is in no doc.

The on-device reader of milestone 12.2 (issue 94) is not touched by any of this.

## Settled

### No back end

- The app calls the AI endpoint straight from the browser, with the user's own key. No proxy is added, also not for an endpoint that refuses calls from a browser.
- The desktop app has the same settings and the same API styles, but its requests (the connection test and the scans) go out from its Rust core, which hands the reply back to the page. This reaches endpoints that refuse a browser. Settled on 2026-12-29; it replaces "the same browser code path at first".
- Anyone who opens the app can scan by putting in their own key. There is no sign-in flow.

### Any endpoint of two API styles, not one provider

- The app supports any endpoint that speaks the Anthropic style or the OpenAI style of API. It has no built-in list of providers.
- The ten-receipt test stays, as the way the user picks a model for himself. It is planned in the next planning flow and runs as a throwaway script outside the app.

### Settings and the connection check

1. The user fills in the API style, the base URL and the key.
2. A "Test" button checks the connection: the key is valid and the endpoint answers a browser.
3. Only after that the model is chosen. The list of models comes from the endpoint's own list (`GET /v1/models` in both styles), with free text for an endpoint that has no list.
4. Only after a model is chosen, the image test runs: a small image is sent, so a model that cannot read images fails in settings and not in the middle of a scan.

- An effort level is chosen beside the model. Its first choice is "Provider default", which sends no effort field.
- When the endpoint says which levels a model supports (the capabilities of the Anthropic style), only those are offered. Otherwise a fixed list (low, medium, high) is offered, and a level the endpoint refuses is reported.
- Where the endpoint says whether a model reads images, models that cannot are left out of the list.

### What is sent

- One request per receipt. A long receipt in several photos is one request with all its photos. Several receipts at once are one request each.
- The photo is made smaller before it is sent.
- All names of the user's items, products and categories go with every scan. The lists are short, so they are not narrowed down.

### What comes back

- The model returns JSON: the header (shop, date, printed total) and per line the printed text, quantity, unit price, amount and discount. The app builds the proposed rows itself. The model does not write quick line text.
- Amounts come back as printed text, and the app turns them into minor units.
- The app asks for JSON in the prompt and checks the reply itself. It does not rely on an endpoint's forced JSON output, since compatible endpoints differ.
- A reply that fails the check is sent back to the model with the error, so that it can fix its reply. A scan that still fails says so and leaves nothing, and the receipt can be scanned again or typed by hand.
- Matching a line to an earlier printed text at the same shop stays in the app, as the rules say. The model only suggests for a line with no match.

## Where it stands in the docs

- `docs/milestones/12-receipt-scanning.md`: Rules, Check early, six checks under "Done when", and the device settings.
- `docs/planning/feature-scope.md`: the reader rules under "Receipt scanning", and the row "Scanning endpoint" in the table of settings.
- `docs/planning/data-model.md`: the `settings` row names the scanning endpoint.
- Left as they are, since they still hold: "the scanning key" in `GLOSSARY.md`, in the backup rule of the feature scope and in the check "The scanning key is in no backup".

## Known limits

- An endpoint that does not allow calls from a browser cannot be used. The browser reports this only as a network failure, so the Test button can say that the endpoint did not answer, not why.
- The key sits in the browser's storage, where any script of the page can read it. The settings should advise a key with a low spend limit.
- The list of models of an OpenAI-style endpoint says nothing about images or effort levels.
- Not verified: which compatible providers allow browser calls and have a list of models. The Anthropic facts were read in its docs on 2026-12-28; the OpenAI ones are from memory.

## Yet to settle

Proposed in the discussion and not answered:

1. **How many retries** after a reply in a wrong format. Proposed: two, then the scan fails.
2. **One saved endpoint or several** to switch between. Proposed: one; another provider is tried by overwriting the fields.

Raised and left open:

3. **The rough cost per receipt.** The rule "Settings says this and shows the rough cost per receipt" is unchanged in the feature scope, but with any endpoint the app does not know the price. Drop it, show the number of tokens of the last scan, or let the user type a price.
4. **Which model the user scans with.** The ten-receipt test decides, and the test itself is planned in the next planning flow.
5. **How the desktop app's Rust core makes the requests** (settled that it does, see "No back end"): Tauri's HTTP plugin or an own command, which addresses its capability allows when the user types the base URL, and whether extra request headers can be set (OpenCode Go needs `x-opencode-session`). Facts are in `research.md`.

Not discussed yet:

6. **Where the key is kept** in the browser, and whether a profile with a password encrypts it.
7. **What a change of the base URL or the key does** to the chosen model and the passed tests. Likely both are cleared.
8. **How small the photo is made** before it is sent, and whether that is the same size as the kept photo.
9. **The exact shape of the JSON.** It needs a place for a number the reader was unsure of, for a receipt-wide discount and for lines the reader cannot place, since the rules mark or list all three.
10. **The fixed list of effort levels** for an endpoint that lists none. The OpenAI style names its levels differently per model.
11. **A scan that takes long:** a time limit, and whether a running scan can be stopped.
12. **The hosted app's rules on where it may connect.** A base URL the user types must not be blocked by a content security policy. To check when planning.

## Settled in the grilling of 2026-12-30, round 1

Facts are in `research.md` and `prototype/RESULTS.md`. Where a point here differs from one above, this one holds.

- **The desktop app's Rust path is part of 12.1.** How it is chosen (always, or only after a failed call from the page) is asked in round 2.
- **The OpenAI style is Chat Completions only.** The Responses shape is not supported.
- **The base URL** is typed up to and including the version part (`https://openrouter.ai/api/v1`). The app only adds `/models`, `/chat/completions` or `/messages`, and shows an example of each style as a hint.
- **How the key is sent** is fixed by the style: the Anthropic style sends `x-api-key`, `anthropic-version` and Anthropic's browser opt-in header; the OpenAI style sends `Authorization: Bearer`.
- **Plain `fetch`, no SDK:** one small file per style, taking the `fetch` it is handed, as `prototype/reader.ts` does.
- **One saved endpoint.** (Point 2.)
- **A change of the API style, the base URL or the key** clears the chosen model and both passed tests. A change of the model clears only the image test. (Point 7.)
- **The key is an ordinary device setting** in the profile's database, encrypted only when the profile has a password. Settings advises a key with a low spend limit. (Point 6.)
- **The effort level stays**, as settled before.
- **One retry** for a reply in a wrong format. A failed connection or a reply cut off at the token limit fails at once with its reason. (Point 1.)
- **The sent photo** is turned upright, made 2048 px on its longest side as JPEG, and the kept photo is the same file. (Point 8.)
- **The reply is streamed**, with a limit of 3 minutes and a Stop button on a running scan. (Point 11.)
- **The cap on reply tokens** is 16,000 by default and can be changed under advanced settings.
- **The rough cost per receipt is dropped.** Settings says what is sent and advises a spend limit on the key. (Point 3.)
- **Which model (point 4):** the user's own choice in Settings; the test's verdict is in `prototype/RESULTS.md`.
- **Point 12:** no content security policy exists today, so a typed base URL is not blocked.

## Settled in the grilling of 2026-12-30, rounds 2 and 3

Facts on the current code are from a read of the code on that day (no "save a whole receipt" exists; unsaved rows live in one tab's memory; the app stores no files).

The reader:

- **The desktop app sends every scanning request through the Rust core**, from the start, with no fallback. A page cannot tell a CORS refusal from any other failure to connect.
- **Extra headers:** advanced settings hold "Extra headers", one `name: value` per line, sent with every request. OpenCode Go needs `x-opencode-session` (any made-up text) and its own `user-agent`.
- **Effort levels:** the endpoint's own list where it gives one; otherwise "Provider default", low, medium, high. A refused level is reported as the endpoint's error. (Point 10.)
- **HEIC:** a decoder is shipped for browsers that cannot open HEIC. Which one, and its licence, is in `research-2.md`.
- **No connection:** not detected. A scan with no answer says "The endpoint did not answer. Check the connection and the base URL". A missing key is reported before any request.

The scan:

- **An unaccepted scan lives in the memory of the tab that scanned.** A refresh loses it; the browser's "Leave this page?" warning shows while a scan waits.
- **A scan closes the open receipt first** and stays outside the shared "open receipt" while it is a proposal. Accepting saves the receipt and all its rows in one write and leaves it open like a typed one.
- **New names:** a scan proposes only new item names and a new shop, never a new product or unit. An unknown printed unit leaves the unit empty and marks the row. A name the user creates by hand in a cell of a proposed row is created at once, as today, and stays when the scan is discarded.
- **The shop:** the names of the user's shops are sent too, so the reader picks the existing shop; one it does not find becomes "Create ..." with the printed name. This widens the rule on what is sent.
- **Changing the shop of a proposal** matches again the rows the user has not edited.
- **The same printed text** is equal after ignoring case and repeated spaces. **A near one** differs by one letter, or one text is the beginning of the other and at least 6 letters long. Further away is no match.
- **The "check this" mark** exists only while the row is a proposal. Nothing is stored.
- **Several files** are one receipt each by default, with a choice "These are one long receipt" before the scan starts. Requests run side by side; proposals wait in a queue and show one at a time.
- **Sources:** the file chooser only, on desktop and mobile. No camera capture in 12.1.
- **Photos are not stored.** The photo is kept only while its scan is a proposal, to show beside the grid. Out of 12.1 and moved to later versions: the stories "look at a receipt's photo later" and "export the photos", the rules on keeping and exporting, the `receipt_photos` table, the setting "keep receipt photos" and the check on "Export photos".

Still open in round 3: paste and drop, the keys, a line with a discount, reading printed numbers, a scan in a second tab, and settings changed while a scan runs.
- **The HEIC decoder** (settled 2026-12-30): the web app ships `libheif-js` as its own lazily loaded file, with a line in Settings naming it and its licence (LGPL-3.0). The desktop app ships none, since its web view opens HEIC by itself. Browsers turn a photo upright by themselves when it is drawn, so the app has no rotation code. Facts in `research-2.md`.
- **Paste and drop are out of 12.1.** Only the file chooser; on a phone it offers the camera and the library by itself.
- **The keys:** Cmd+Enter (Ctrl+Enter) accepts the scan and works while typing in a cell. "Discard the scan" is a command without its own key that asks "Discard this scan?" first. "Scan a receipt" gets a prefix key when built.
- **A line with a discount:** the row's amount is the paid amount (printed amount less the discount), and the printed amount is its price before discount.
- **Printed numbers:** a lone separator with three digits after it is thousands in an amount ("1,234" is 1234) and a decimal in a quantity ("0,456" is 0.456).
- **A second tab** holds its own scan, with no sign in other tabs. A restore or an exit in another tab loses a waiting scan, as it loses unsaved rows today.
- **A running scan** finishes with the endpoint it started with. A change in Settings applies from the next scan.
- **The Rust core sends through Tauri's HTTP plugin**: a permission for any HTTPS address (`https://*:*`) and for `http://localhost:*` and `http://127.0.0.1:*`, redirects limited to allowed addresses, no cookies kept. Check early in the build: one real call to OpenCode Go with a key, to confirm that the plugin's `Origin` header does no harm; if it does, an own Rust command replaces the plugin.

Still to settle: the look (the mark, the photo beside the grid, the warnings, the queue and the running scan, the scanning group in Settings), then the walk through each "Done when" check.

## The look, settled 2026-12-30

The prototype is in `src/features/transactions/prototype-scan/`, `src/features/settings/prototype-scan/` and `src/shared/prototype-scan/` (not committed; pictures in the session's scratchpad). Run `mise exec -- pnpm dev` and open `/?variant=C` and `/settings?variant=D`.

- **The scan: variant C.** The photo covers the list of days at full height; the add pane shows the proposal as an open receipt in a dashed frame; each marked row has a line under it that says why; the receipt-wide discount and the unplaced lines sit at the foot of the grid; the queue is a rail of pictures above the photo. Added from variant B: a key that jumps to the next marked row.
- **Settings: variant C's dialog with variant B's steps.** One summary row in the group "Receipt scanning" opens a dialog; inside it the steps stand on a numbered rail (done, current, failed, locked) with a "ready to scan" sign.
- **The quick line is hidden while a proposal is open.** A missing line is added with "Empty row"; the quick line comes back after accepting or discarding.
- **Settings is variant D of the prototype** (confirmed 2026-12-30). For the build: the shared dialog needs a wide option; on a phone the dialog fills the screen and scrolls; step 1 must not show as done while the connection test has failed; the row needs its own wording after a passed test with no model chosen; opening the dialog puts the keyboard on the current step.

Open, asked and not yet answered (round 4, each with "yes" recommended): no lit line on the photo and no following of the selected row; rows appear only when the reply has passed the check; proposed rows follow the rules of typed rows and a row with no amount makes Accept refuse; the cursor starts on the item of the first row; each Settings field is saved as it is changed and the two test results are saved; Stop removes the receipt from the queue without asking, and a scan past 3 minutes stays as failed with "Scan again"; at most three requests at once; the duplicate warning has no "Show it". Then the walk through each "Done when" check.

Checks to do early in the build: run the prototype script once with the user's real names of items, products, categories and shops, since the reader's suggestions are untested; expect every row marked on a first scan at a shop.

## Round 4, settled 2026-12-30 (all as recommended)

- **No lit line on the photo** and no following of the selected row: the reply has no positions. The photo scrolls and zooms freely.
- **Rows appear only when the whole reply has passed the check.** A running scan shows the photo, the seconds passed and Stop.
- **Proposed rows follow the rules of typed rows** ("to finish" included). A row with no amount makes Accept refuse, move to that row and say why; nothing is saved.
- **The cursor** starts on the item of the first row; the jump key goes to the first marked row.
- **Settings:** each field is saved as it is changed, no Save button; the two test results are saved too.
- **Stop** ends the request and removes the receipt from the queue without asking. A scan past 3 minutes stays in the queue as failed, with "Scan again".
- **At most three requests at once.**
- **The duplicate warning** names the shop, date and total and has no "Show it".

The plan documents were reworded on 2026-12-30 to hold all of the above: `docs/milestones/12-receipt-scanning.md` (new "Done when"), "Receipt scanning" in `docs/planning/feature-scope.md`, `docs/planning/data-model.md` (no `receipt_photos` in version 1), `GLOSSARY.md` (**Proposal**, **Scanning endpoint**).
