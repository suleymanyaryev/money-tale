# Receipt scanning

Type: grilling
Status: resolved
Blocked by: 04, 06, 10

## Question

What does receipt scanning do in version 1, as its last recording milestone?

- The flow: photo (from phone or laptop, with no sync between them), proposed rows, review in the multi-add grid, add.
- What is kept: the photo, the receipt's own fields (shop, date, total), the link from transactions.
- How proposed rows get the user's category, tags, unit and product; whether the app learns from earlier receipts of the same shop.
- Who reads the receipt (an AI service with the user's own key) and what happens offline. Receipts are in Turkmen and Russian.

Already decided in "Transaction shape": a receipt is optional and stores the header date, wallet and shop, a printed total and a note; every line stores its own values. Scanning adds the photo to that.

From "Products, quantity, units and price history": A scanned line is matched against products (name, item, usual unit and size) and items. A product has no barcode or shop article number in version 1; whether scanning needs them, or a per-shop printed name, is open here.

From "One-line entry syntax": only fields are stored, so scanned lines are proposed as rows of fields, not as quick-line text.

From "Keyboard multi-add grid": scanned lines land in the same grid as typed rows, under a receipt header, and are checked and fixed with the same cell navigation and the same total check.

From "Backup and restore": the backup is data only and never holds the API key. If photos are kept after scanning, this ticket decides whether and how they are backed up.

## Answer

Resolved with the user on 2026-12-20. The user accepted every recommended default.

### The flow

- A scan starts from the multi-add grid on the laptop: one key opens "scan a receipt". The image comes from a file, the clipboard or the laptop camera. The proposed rows land in the grid under a new receipt header.
- Nothing special is built for photos taken on the phone until sync exists. The user moves the photo to the laptop and opens it as a file. A queue of waiting photos belongs to the sync version.
- One receipt accepts several images (a long receipt in two or three shots). Several receipts can be picked at once; each becomes its own receipt in the grid.
- The scanned receipt takes the wallet used last in the grid; the user changes it in the header.
- Nothing is saved until the user saves, as with typed rows.

### What is read

- From the receipt: shop name, date, printed total.
- Per line: the printed text, quantity, unit, size where printed, paid amount, and the price before discount when a discount is printed.
- Receipt-wide discounts and lines the reader cannot place are listed as a warning, not spread over lines.

### Filling the user's fields

- For each line the app first looks for an earlier confirmed transaction with the same printed text at the same shop and copies its item, product, category, unit and size. The newest one wins.
- Only when there is none, the reader suggests from the user's existing items, products and categories. A line with no match keeps the printed text as a proposed new item name and is marked as unsure.
- Every transaction saved from a scan keeps its printed text: one new optional field on a transaction. This is the whole memory; there is no separate list of rules. Fixing a wrong match is fixing that transaction.
- A scanned line never creates an item, product or shop by itself. A new name shows as "Create ..." in the cell and is created on save.
- Products stay without a barcode or shop article number. There is no learning of a shop's receipt layout, in version 1 or later, unless the tests show a shop the reader cannot handle.

### Checking

- A row is marked "check this" when the reader was unsure of a number, when the line had no earlier match, or when quantity times unit price does not equal the amount. Marked rows do not block saving.
- The header shows the difference between the lines' sum and the printed total.
- The photo is shown beside the grid while the receipt is checked. Bringing the selected row's part of the photo into view is done only if the reader gives usable positions; it is not promised for version 1.
- The app warns when a scanned receipt has the same shop, date and printed total as a saved one, and lets the user continue.

### The photo

- After saving, the photo is kept on the device in a reduced size, linked to the receipt and viewable from it. A setting "keep receipt photos" is on by default.
- The data backup holds no photos. A separate "export photos" downloads them as one archive, and restore accepts that archive as an optional second step. A receipt whose photo is missing shows no photo.

### Who reads

- An AI model called directly from the app with the user's own API key; one provider in version 1; the key is stored only on that device. The provider and model are chosen when the milestone is built, after testing about ten real receipts in Turkmen and Russian.
- Settings says that the photo is sent to that provider and shows the rough cost per receipt. Only the photo and the names of the user's items, products and categories are sent; never amounts, people or notes.
- Without a connection or a key the app says why and does nothing else. A failed read leaves the user typing the receipt by hand in the same grid.

### Later versions

- Scanning on the phone and a queue of photos, with sync.
