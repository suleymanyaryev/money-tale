# 08: The locks and the leftovers of milestones 2 and 3

**What to build:** Now that transactions exist, the rules that waited for them hold. The main currency and a wallet's currency are locked once transactions exist. A wallet can be archived only at a real zero balance and deleted only with no transactions. A category with transactions cannot be deleted, its kind is locked, and merging categories moves the transactions to the kept one, with an undo that moves exactly those back.

Spec: `../spec.md` (Database functions: Wallets, Data settings, Categories).

**Blocked by:** 01 (Enter a line and see it land)

**Status:** ready-for-agent

- [ ] Setting the main currency refuses a change once any transaction exists; the existing rates check stays; Settings shows why
- [ ] Saving a wallet refuses a change of currency once it has a transaction; the wallet form shows why
- [ ] Archiving a wallet refuses a non-zero balance worked out with its transactions
- [ ] Deleting a wallet refuses one with transactions, and restoring a deleted wallet still works
- [ ] Deleting a category refuses one with transactions
- [ ] Changing the kind of a top-level category refuses when it or any child has transactions
- [ ] Merging a category moves every transaction to the kept one and returns their ids; undo puts the category back and moves exactly those transactions back
- [ ] Archiving a category with transactions is allowed; it leaves the pickers and stays on its transactions
- [ ] Tests on real SQLite cover each refusal, the merge and its undo
