# 12.1. Receipt scanning

**Goal:** a photo of a receipt becomes proposed rows that only need checking.

## Stories

- From the entering place I can scan a receipt from an image file, the clipboard or the laptop camera.
- The proposed lines appear in the grid under a new receipt, and I check and fix them like typed rows.
- I can scan a long receipt from several images, and several receipts at once.
- The app remembers how I named a printed line at a shop and proposes the same next time.
- I see which rows to check, and the photo beside the grid while I check.
- I can look at a receipt's photo later.
- I can export the photos apart from the backup.

## Rules

[Receipt scanning](../planning/feature-scope.md#receipt-scanning).

This is the one milestone that needs a connection: the reader is an AI model called with the user's own key.

## Check early

- **The reader:** test about ten real receipts in Turkmen and Russian before choosing the one provider.

## Not included

- Scanning on the phone and a queue of photos (later versions, with sync)
- Reading without a connection (milestone 12.2)
- Photos inside the backup file (later versions)

## Done when

- [ ] A scanned receipt appears as proposed rows, and nothing is saved until it is accepted with one key
- [ ] Discarding a scan leaves no transaction, item, product, shop or photo
- [ ] A line seen before at the same shop gets the item, product, category, unit and size of its newest earlier transaction
- [ ] A line whose printed text differs by a letter from an earlier one at the same shop gets the same proposal and is marked "check this"
- [ ] A row is marked "check this" when quantity times unit price does not equal the amount
- [ ] A receipt with the same shop, date and printed total as a saved one gives a warning
- [ ] Only the photo and the names of items, products and categories are sent; no amount, person or note
- [ ] Without a connection or a key the app says why, and the receipt can be typed by hand
- [ ] The scanning key is in no backup
- [ ] "Export photos" downloads one archive, and restore can take it as a second step
- [ ] The evening with 4 long receipts is entered with scanning and timed. The aim is about 15 minutes

## Tables released

| Table | Columns |
|---|---|
| `receipt_photos` | `receipt_id`, `position`, `created_at` |
| `transactions` (added) | `printed_text` |

Device settings added: the scanning key and "keep receipt photos".
