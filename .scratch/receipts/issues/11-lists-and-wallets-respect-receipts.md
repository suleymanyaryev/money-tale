# 11: Lists and wallets respect receipts

**What to build:** Tidying never leaves a receipt pointing at something gone. Merging two shops, events, people or tags moves receipt headers too, and undo puts them back. A shop, event, person, tag or wallet that a header uses cannot be deleted, and I am told why.

Spec: `../spec.md` (Database functions: Wallets and lists).

**Blocked by:** 04 (Tags, people and event on the slip)

**Status:** resolved

- [x] Merging shops or events moves the receipts that use the removed one, and its undo moves exactly those back
- [x] Merging people or tags moves the receipt links; a header that had both keeps one link, and undo restores both
- [x] Deleting a shop, event, person or tag is refused while a receipt header uses it, also when no line does, with a reason that names the receipt as the cause
- [x] The Lists page and the command palette offer Delete only when it can happen, counting receipt headers too
- [x] Deleting a wallet, or changing its currency, is refused while a receipt header uses it, also when every line has another wallet
- [x] Tests on real SQLite cover each merge with its undo and each refusal

## Comments

- An open header with no lines yet counts as a receipt header: it blocks a delete and a wallet currency change, and a merge changes it. Undo of the merge puts it back only if the header has not been changed or closed since; otherwise it keeps the kept name.
