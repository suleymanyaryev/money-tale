# 12: The opening balance of a wallet keeps its value

**What to build:** Saving a wallet that has transactions never moves its balance unless the user changes the opening balance. Today the form's "Opening balance" field shows the current balance, and Save writes that as the opening balance, so the transactions count twice. The bug is older than this milestone; the user asked for the fix here on 2026-12-23.

Spec: none of its sections. Found while building ticket 09.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] The "Opening balance" field shows the stored opening balance; the pane still shows the current balance beside the name
- [ ] Saving the form with nothing edited, or with only the name edited, leaves the balance of a wallet with transactions as it is
- [ ] Changing the opening balance moves the balance by the same difference
- [ ] A new wallet, and a wallet with no transactions, work as before
- [ ] A test on real SQLite, and a page test with a wallet whose balance differs from its opening balance
