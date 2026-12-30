Closes #12

Typing long paper receipts takes most of an evening in the app. Now you take a photo and only check the rows.

**What you'll notice**

- "Scan a receipt" (`Ctrl+B`, then `F`) turns photos into rows next to the photo. HEIC works too.
- Nothing is saved until you press `Cmd+Enter`.
- Things you bought at the same shop before fill themselves in. Rows to check say why.
- You can scan several receipts at once, or one long one in parts.
- It warns you about a receipt you already saved, or a total that doesn't add up.
- "Scanning endpoint" in Settings: your own AI model and key. Only the photo and your item, product, category and shop names are sent.

**Please check**

- Scan one of your own long receipts, and time an evening of four. The aim is about 15 minutes.
- Try a HEIC photo in Safari, Firefox and the desktop app. The other things to try by hand are listed below.
- New items get the whole printed text as their name, which can be very long. OK for now?
- On a 1,280 pixel wide window the categories are cut short ("Dairy,…") while People and More stand empty. Leave it, or change the column widths, also for typing?
- Pressing "Update" during a scan asks "Leave this page?". Kept, so you don't lose the scan.

Checks: all green (check, e2e in Chrome and WebKit)


<details>
<summary>For agents</summary>

## Changes

**The scan** (`src/features/transactions`)
- "Scan a receipt" (`prefix f`) takes one or more photos. Several files are one receipt each, or one long receipt. At most three run at once, and a rail above the photo shows how each stands.
- A receipt that was read shows as a **Proposal** in the place of the add pane, with its photo beside it. Nothing is saved until Cmd+Enter (Ctrl+Enter) accepts it, and then all of it is saved in one write (`src/db/proposals.ts`). "Discard the scan" asks first and leaves nothing.
- Accept checks the proposal before it writes. What cannot be saved, such as a missing amount, a refund without an expense category or a name deleted in another tab, is said on its cell with the cursor there. When the matches of a changed shop could not be read, the shop field says so and nothing is saved.
- Accept does nothing in the first half second that a proposal shows, so a double press cannot accept the next one unseen (`utils/accept-or-discard.ts`).
- A line that the shop printed before gets the item, product, category, unit and size of its newest transaction (`logic/proposal.ts`, `logic/printed-text.ts`). A row to check says why under it (`logic/row-reasons.ts`), and `alt+m` goes to the next one.
- A receipt that was saved before, a total that does not add up, a receipt-wide discount and lines that could not be placed are said on the proposal.
- The browser asks before a refresh or a close while a scan runs or a proposal waits. A restore or an exit in another tab drops the scan without the question.

**The scanning endpoint** (`src/features/scanning`)
- One dialog in Settings sets it up: API style (Anthropic's or OpenAI's Chat Completions), base URL and key, the connection test, the model with its effort level, and the image test. The cap on reply tokens and extra headers are under "Advanced settings".
- The reader sends the photos of a receipt and the names of items, products, categories and shops to that endpoint, and to nothing else.
- HEIC photos open in every browser. Where the browser cannot open one, the web app loads `libheif-js` as a file of its own.

**The desktop app** (`src-tauri`, `src/shared/desktop/fetch-through-core.ts`)
- Every request of scanning goes out through the app's core, so an endpoint that refuses a browser works too.

**Data.** Released: `transactions.printed_text`. A new device setting `scanning-endpoint` holds the endpoint with its key and is in no backup.

New dependencies: `libheif-js`, `@tauri-apps/plugin-http` and the crate `tauri-plugin-http`.

Docs: `README.md`, `GLOSSARY.md`, `docs/architecture.md`, `docs/planning/feature-scope.md`, `docs/planning/data-model.md`, `docs/milestones/12-receipt-scanning.md`. Spec and tickets: `.scratch/receipt-scanning/`.

## Acceptance criteria

`scan`, `proposal` and `photo` are the tests `transactions-scan`, `transactions-proposal` and `transactions-photo` in `src/features/transactions/pages`. `e2e` is `e2e/scanning.test.ts`, which runs in Chrome and WebKit.

The scan:

- [x] A scanned receipt appears as proposed rows, and nothing is saved until it is accepted with one key: `e2e`, `proposal`
- [x] Accepting saves the receipt and all its rows in one go and leaves the receipt open: `e2e`, `src/db/proposals.test.ts`
- [x] A row with no amount makes Accept refuse, move to that row and say why, and nothing is saved: `proposal`
- [x] Discarding a scan asks first and leaves no transaction, and no item or shop that the scan proposed: `e2e` compares a backup before and after
- [x] A line seen before at the same shop gets the item, product, category, unit and size of its newest earlier transaction: `e2e`, `logic/proposal.test.ts`
- [x] A line whose printed text differs by a letter from an earlier one at the same shop gets the same proposal and is marked "check this": `logic/printed-text.test.ts`, `logic/proposal.test.ts`
- [x] A row is marked "check this" when quantity times unit price does not equal the amount: `e2e`, `logic/proposal.test.ts`
- [x] A marked row says why it is marked, a key jumps to the next marked row, and no mark is left once the scan is accepted: `e2e`, `proposal`
- [x] Changing the shop of a proposal matches again the rows not yet edited: `proposal`
- [x] A receipt with the same shop, date and printed total as a saved one gives a warning: `e2e`, `proposal`
- [x] A receipt-wide discount and lines the reader could not place show at the foot of the grid and are in no row: `proposal`
- [x] Several files scan as one receipt each or as one long receipt, at most three at a time, and their proposals show one after another: `scan`
- [x] A running scan can be stopped, and one that takes longer than 3 minutes fails and can be scanned again: `scan`, `read-receipt.test.ts`
- [x] A refresh or closing the tab while a scan waits asks first: `e2e` for the refresh. A close raises the same event of the browser
- [ ] A HEIC photo scans in Chrome, Firefox, Safari and the desktop app: seen in Chrome and in Playwright's WebKit (`e2e`, and one phone photo). Firefox, Safari itself and the desktop app are still to be tried by hand

What is sent:

- [x] Only the photo and the names of items, products, categories and shops are sent; no amount, person or note: `e2e` looks for them in the request
- [x] A reply in a wrong format is sent back to the model once with the error, and a scan that still fails says so and leaves nothing: `read-receipt.test.ts`, `scan`
- [x] Without a ready endpoint "Scan a receipt" says "No scanning endpoint is set" and offers "Open Settings"; a scan that got no answer says so; the receipt can be typed by hand: `scan`, `read-receipt.test.ts`

The scanning endpoint:

- [x] An endpoint of the Anthropic style and one of the OpenAI style can each be set and scan a receipt: tried on real ones, see below
- [x] "Test" says whether the key is valid and the endpoint answers, and the model can be chosen only after it passed: `test-connection.test.ts`, `scanning-settings.test.tsx`. An endpoint that gives its list of models to anyone, such as OpenRouter, passes with a wrong key, and the image test then fails
- [x] The models to choose from come from the endpoint, and a model can be typed when the endpoint lists none: `scanning-settings.test.tsx`
- [x] A model that cannot read images fails the image test in Settings, not in a scan: `test-image-reading.test.ts`
- [x] A change of the API style, the base URL or the key clears the model and both tests: `scanning-settings.test.tsx`
- [x] With the effort level at "Provider default" no effort level is sent: `chat-request.test.ts`, `anthropic-style.test.ts`
- [x] The cap on reply tokens and the extra headers of the advanced settings are sent with every request. The list of models gets the headers only, as it has no reply of a model to cap
- [x] In the desktop app an endpoint that refuses a browser scans a receipt: tried on OpenCode Go, see below
- [x] The scanning key is in no backup: `e2e`, `src/db/scanning-endpoint.test.ts`

The aim:

- [ ] The evening with 4 long receipts is entered with scanning and timed. The aim is about 15 minutes: left to the user

Every milestone is done only when:

- [x] Everything new works by keyboard alone, and its shortcuts are in the command palette: `e2e` uses no mouse. The buttons of a failed receipt in the rail are reached with Tab and have no key
- [x] Everything new works with the network off, unless the milestone says otherwise: this one needs its endpoint. `e2e` scans with the app's own site stopped
- [x] Every page opens and is readable at phone width: `photo`, `scan`, and pictures at 390 pixels
- [x] It works in light and dark: the stories run in both
- [ ] A delete can be undone right after it: a proposed row that is deleted and a discarded scan have no Undo, as nothing of them was saved. Accept has none either; the saved rows are deleted, and brought back, like any other
- [x] Data from the previous milestone still opens after the update: one optional column was added, `src/db/schema.test.ts`
- [x] New tables and columns are in the backup and come back on restore: `src/db/proposals.test.ts`
- [x] Unit tests cover the money logic, and one Playwright test covers the main flow offline: `printed-numbers.test.ts`, `logic/proposal.test.ts`, `e2e`

## Tried on real endpoints

On 2026-12-30, with a made-up receipt of five lines in Turkmen and Russian. Shop, date, total, amounts and printed texts were right in all three.

- **Anthropic style**, `api.anthropic.com`, `claude-sonnet-5-6`, web app: image test 1.4 s, scan 4.8 s. A second scan of the same photo matched every row without a mark and warned about the saved receipt.
- **OpenAI style**, OpenRouter, `particle-ai/particle-1:free`, web app: image test 2.9 s, scan 19 s. Two other free models were busy, which showed that the app hid the provider's reason. It now shows it.
- **Desktop app**, OpenCode Go, which refuses a browser, `deepseek-v4.1-flash`: image test 1.5 s, scan 10 s, its reply streamed. This was the desktop build in the app's core with a hidden window, not the packed app.

A wrong key said so on Anthropic and OpenCode Go.

**Suggestions, tried with made-up names** (ticket 02, `.scratch/receipt-scanning/prototype/RESULTS.md`): 13 real receipts, 81 lines, `claude-sonnet-5-6`. No name was invented, all numbers and totals were right. After two changes of the prompt: 54 items suggested, 49 right, 4 debatable, 1 wrong; no wrong units. Only four receipts were read again with the final prompt. The user's own names are untried.

## To try by hand

1. **The evening:** scan four long receipts, check and accept them, and time it. The aim is about 15 minutes.
2. **HEIC in the browsers:** `pnpm build && pnpm preview`, set an endpoint, `prefix f`. In Chrome, Firefox and Safari a `.heic` and a `.heif` file can be chosen, and one phone photo scans. In the developer tools, Network shows `libheif-bundle` in Chrome and Firefox and not in Safari.
3. **The desktop app:** `pnpm desktop:build`, open it, set an endpoint, scan a receipt from the file chooser, scan again and press Stop, and scan one HEIC photo. The endpoint's dialog has no line on libheif.
4. **The desktop app with an endpoint that also answers a browser:** the same scan once, with Anthropic or OpenRouter.
5. **The key `alt+m`:** in Safari and in Chrome, type in a cell of a proposal and press Option+M. The cursor goes to the next marked row, and no `µ` is left in the cell.
6. **A phone:** scan one photo from the hosted app, and go between "Photo" and "Rows".
7. **After it is published:** in Chrome, scan a HEIC on the hosted address. It fails if Cloudflare Pages does not serve the decoder's `.mjs` file as JavaScript.
8. **An effort level:** choose one that the model lists and scan. No real endpoint was asked with one.

## Notes

- "Update" with a scan open: the browser asks "Leave this page?", as for a refresh. The user agreed to keep it.
- The scripts of the reader test are only on the local branch `prototype/receipt-scanning`, with the prototype of the look.

- `e2e/prefix-keys.test.ts` now waits for the rows of Settings that load late. It failed now and then in WebKit, on `main` too. The new endpoint row keeps its height while it loads.

**Known limits**

- On a first scan at a shop every row is marked, since no line has an earlier match.
- The desktop app asks nothing when its window is closed while a scan runs or a proposal waits. The scan is lost.
- Every install of the web app downloads the HEIC decoder once, in the background, about 0.5 MB packed.
- The key of a profile without a password is readable in its database file, and any script of the page could read it. Settings advises a key with a low spend limit.
- The web app cannot use an endpoint that refuses a browser, and can only say that it did not answer.
- `libheif-js` is under the LGPL-3.0. It ships as a file of its own, unchanged, and Settings names it.
- The desktop app may send to any HTTPS address, since the user types the address.
- An endpoint with no list of models at all (404) cannot be set up, and one with no key needs any text as its key.
- The desktop app trusts only the usual certificate authorities, and reaches plain HTTP only on this computer.
- In Safari, a dialog that was opened by a click gives the keyboard back to the page and not to its button, since Safari gives no button the keyboard on a click. All dialogs of the app do so.

**The twelve points left open in issue 12**

1. Retries: one, and only for a reply in a wrong format.
2. Saved endpoints: one at a time.
3. The rough cost per receipt: dropped, as the app does not know an endpoint's prices.
4. Which model: the user's choice. Nine were compared in `.scratch/receipt-scanning/prototype/RESULTS.md`.
5. The desktop app sends through its core, with Tauri's HTTP plugin.
6. The key is kept in the profile's database, in a device setting, and is encrypted only with a password on the profile.
7. A changed API style, base URL or key clears the model and both tests. A changed model clears the image test.
8. The photo is sent at 2048 pixels on its longest side, as JPEG at quality 80.
9. The shape of the JSON is `src/shared/receipt-reading/reading.ts`, checked by the app itself.
10. The fixed effort levels are "Provider default", low, medium and high.
11. A long scan: the reply is streamed, the seconds and "Stop" show, and it fails after 3 minutes, which include opening the photo.
12. Where the hosted app may connect: `public/_headers` sets no rule, so any endpoint that the user types works.

**Lint rules disabled**, each with its reason beside it: `no-event-handler` in `use-endpoint-tests.ts` and `use-list-scroll.ts`; `no-array-index-key` in `files-dialog.tsx`, `photo-pane.tsx` and `proposal-foot.tsx`; `no-restricted-syntax` in `proposal-pane.tsx` and `photo-files.ts`.

**Commands**

- `pnpm check` -> pass (6,026 unit and integration tests, 980 story tests)
- `pnpm build && pnpm e2e` -> pass (68, and 1 skipped as it is for WebKit only)
- `pnpm build && pnpm e2e:webkit` -> pass (69)

</details>
