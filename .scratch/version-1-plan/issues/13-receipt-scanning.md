# Receipt scanning

Type: grilling
Status: open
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
