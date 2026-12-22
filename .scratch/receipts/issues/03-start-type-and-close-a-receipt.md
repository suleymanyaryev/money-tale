# 03: Start, type and close a receipt

**What to build:** `prefix r` starts a **Receipt** from any pane of the Transactions page. A paper slip opens beside the grid with the date and wallet filled in and the cursor on the shop. While it is open every quick line becomes a line of the receipt, with its date, wallet and shop, and the grid shows only those lines. The same key closes it, and lines are single lines again on the date and wallet I had before. An open receipt is still open after a restart, also when it has no lines yet. This is the tracer bullet: the later tickets add to this slip.

Two locks keep half-built states safe. The slip's fields can be changed only until the first line is saved (ticket 05 lifts that), and deleting the only line of a receipt is refused with a reason (ticket 09 lifts that).

Spec: `../spec.md` (Tables; When a receipt is stored; Database functions: Receipts, Add a line; The quick-line reader; The add pane; Keys and commands). Look: variant D of the prototype, see Further Notes.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The `receipts` table and the `receipt_id` and `position` columns of `transactions` exist as the milestone lists them, with an index on `receipt_id`, and are in the released list of the schema test
- [x] The first line creates the receipt and the line in one write transaction; before that the header lives only in the device setting for the open receipt
- [x] Every line stores its own date, wallet and shop, equal to the receipt's, and rising positions
- [x] `prefix r` starts a receipt with the cursor on the shop, and closes it leaving the keyboard where it is, or on the date field when its field has gone; it is in the command palette and in the strip; with a transaction's details open it first returns to the add pane
- [x] Closing a receipt with no lines leaves nothing behind; text in the quick line stays when starting and closing
- [x] The slip looks as in variant D and holds Shop, Date and Wallet with the cells' editors, suggestions and "Create …"; Shop takes a plain name; an unreadable value stays in its field with the reason and is not kept; each field is saved when left
- [x] Enter and Tab go to the next field and Shift+Tab back; Enter on the last field stays; Tab goes on to the grid; only `prefix 3` goes to the quick line
- [x] The grid is the existing batch grid with all its columns; while a receipt is open it shows all of that receipt's lines and nothing else; the selected cell and the newest line scroll into view
- [x] The quick line and "Reads as" keep the full width under the slip and the grid; "Reads as" names "receipt" as the source of date, wallet and shop
- [x] `$cash` replaces the wallet on one line; `shop:` and `date:` on a receipt line are unreadable with the reason, in the quick line and in the More cell
- [x] Changing the date or shop of one receipt line is refused by the database functions, pointing to the header
- [x] An empty row added while a receipt is open becomes its line; clearing the batch leaves the open receipt
- [x] The day list follows the open receipt's date; the add pane's own date and wallet are unchanged after closing
- [x] After a restart the receipt is open with its lines, or with the header typed so far; a setting that names a missing receipt means none is open
- [x] At phone width the slip stands above the grid; it works in light and dark
- [x] Tests on real SQLite cover the first and later lines and both forms of the setting; pure tests cover the reader with a receipt open; page tests cover start, type, close and where the keyboard is after each; the slip has stories (empty, filled, refused value)

## Comments

- `Alt+[` and `Alt+]` are off while a receipt is open. Ticket 05 lets them step the receipt's date.
- `receipts.ts` imports `transactions.ts`, so ticket 09's delete of a receipt with its last line cannot import back: shared SQL needs a file both can import.
