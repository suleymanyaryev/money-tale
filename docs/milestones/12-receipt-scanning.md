# 12.1. Receipt scanning

**Goal:** a photo of a receipt becomes proposed rows that only need checking.

## Stories

- From the entering place I can scan a receipt from an image file.
- The proposed lines appear in the grid under a new receipt, and I check and fix them like typed rows.
- I can scan a long receipt from several images, and several receipts at once.
- The app remembers how I named a printed line at a shop and proposes the same next time.
- I see which rows to check and why, and the photo beside the grid while I check.

## Rules

[Receipt scanning](../planning/feature-scope.md#receipt-scanning).

This is the one milestone that needs a connection: the reader is an AI model called with the user's own key, at an endpoint the user sets. There is no server of ours in between. The web app calls from the page; the desktop app sends through its own core.

## Check early

Done before the build, with the results in `.scratch/receipt-scanning/`:

- **The reader:** 13 real receipts in Turkmen and Russian were read by nine models with a throwaway script (`prototype/RESULTS.md`).
- **Calls from a browser:** which endpoints answer a browser and list their models (`research.md`).

To do first in the build:

- **The desktop app's core:** send one real scan to an endpoint that refuses a browser (OpenCode Go) through Tauri's HTTP plugin, with a streamed reply. If the `Origin` header that the plugin adds does harm, an own command replaces the plugin.
- **The reader's suggestions:** run the script once with the user's real names of items, products, categories and shops. The test sent no names.

## Not included

- Keeping a receipt's photo, looking at it later and exporting the photos (later versions)
- Scanning from the camera inside the app, from the clipboard or from a dropped file (later versions)
- A queue of photos taken on the phone (later versions, with sync)
- Reading without a connection (milestone 12.2, closed as not built)

## Done when

The scan:

- [x] A scanned receipt appears as proposed rows, and nothing is saved until it is accepted with one key
- [x] Accepting saves the receipt and all its rows in one go and leaves the receipt open
- [x] A row with no amount makes Accept refuse, move to that row and say why, and nothing is saved
- [x] Discarding a scan asks first and leaves no transaction, and no item or shop that the scan proposed
- [x] A line seen before at the same shop gets the item, product, category, unit and size of its newest earlier transaction
- [x] A line whose printed text differs by a letter from an earlier one at the same shop gets the same proposal and is marked "check this"
- [x] A row is marked "check this" when quantity times unit price does not equal the amount
- [x] A marked row says why it is marked, a key jumps to the next marked row, and no mark is left once the scan is accepted
- [x] Changing the shop of a proposal matches again the rows not yet edited
- [x] A receipt with the same shop, date and printed total as a saved one gives a warning
- [x] A receipt-wide discount and lines the reader could not place show at the foot of the grid and are in no row
- [x] Several files scan as one receipt each or as one long receipt, at most three at a time, and their proposals show one after another
- [x] A running scan can be stopped, and one that takes longer than 3 minutes fails and can be scanned again
- [x] A refresh or closing the tab while a scan waits asks first
- [ ] A HEIC photo scans in Chrome, Firefox, Safari and the desktop app

What is sent:

- [x] Only the photo and the names of items, products, categories and shops are sent; no amount, person or note
- [x] A reply in a wrong format is sent back to the model once with the error, and a scan that still fails says so and leaves nothing
- [x] Without a ready endpoint "Scan a receipt" says "No scanning endpoint is set" and offers "Open Settings"; a scan that got no answer says so; the receipt can be typed by hand

The scanning endpoint:

- [x] An endpoint of the Anthropic style and one of the OpenAI style can each be set and scan a receipt
- [x] "Test" says whether the key is valid and the endpoint answers, and the model can be chosen only after it passed
- [x] The models to choose from come from the endpoint, and a model can be typed when the endpoint lists none
- [x] A model that cannot read images fails the image test in Settings, not in a scan
- [x] A change of the API style, the base URL or the key clears the model and both tests
- [x] With the effort level at "Provider default" no effort level is sent
- [x] The cap on reply tokens and the extra headers of the advanced settings are sent with every request
- [x] In the desktop app an endpoint that refuses a browser scans a receipt
- [x] The scanning key is in no backup

The aim:

- [ ] The evening with 4 long receipts is entered with scanning and timed. The aim is about 15 minutes

## Tables released

| Table | Columns |
|---|---|
| `transactions` (added) | `printed_text` |

Device settings added: the scanning endpoint (its API style, base URL, key, model, effort level, cap on reply tokens and extra headers, with the results of its two tests).
