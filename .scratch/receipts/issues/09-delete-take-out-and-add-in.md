# 09: Delete, take out and add in

**What to build:** I can take a line out of a receipt, and it keeps everything it had. I can put a single transaction into the open receipt, and it takes the receipt's date and shop. A receipt whose last line is deleted or taken out disappears; while it is open, its slip stays so I can go on typing. Each of these can be undone right after, with the receipt and its header back as they were.

Spec: `../spec.md` (When a receipt is stored; Database functions: Receipts and Transactions; Keys and commands).

**Blocked by:** 08 (See and continue saved receipts)

**Status:** ready-for-agent

- [ ] "Take out of the receipt" clears the line's receipt and position and changes nothing else
- [ ] "Add to the open receipt" puts the transaction last, sets the receipt's date and shop, keeps its wallet, event, people and tags, and takes the rate again when the date changed; it is refused for one already in a receipt
- [ ] Both are in the command palette only when they can happen, and act on the transaction chosen in the list or the selected grid row
- [ ] Deleting or taking out the last line deletes the receipt and its links in the same write transaction; the lock from ticket 03 is gone
- [ ] When that receipt was open, its header moves back to the device setting and the slip stays
- [ ] Undo of a delete, a take-out and an add-in puts back the line at its position, and the receipt under its old id with its links when it had gone, open again if it was
- [ ] Undo of a delete is refused with the reason when the receipt has gone by other means, or its date or shop has changed since
- [ ] Tests on real SQLite cover each move, the last line and every undo and refusal; page tests cover the palette commands and the slip staying open
