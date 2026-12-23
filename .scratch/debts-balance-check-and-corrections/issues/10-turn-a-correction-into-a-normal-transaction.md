# 10: Turn a correction into a normal transaction

**What to build:** When the user remembers what a counted difference was, they give the **Correction** a real category in its details and it becomes a normal transaction. The amount never changes sign, so the wallet's balance does not move.

Spec: `../spec.md` (Database functions: transactions, "Changing a correction" and "Receipts"; The details pane, "A correction"; choices 8 and 11; user stories 99 to 107).

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] A correction opens in the ordinary details, with Correction in its Category row and no Refund row
- [ ] A minus correction given an expense category (one the user manages, or Commission) becomes an ordinary expense with the same amount
- [ ] A minus correction is refused an income category, with the reason staying in the row
- [ ] A plus correction given an income category becomes an ordinary income with the same amount
- [ ] A plus correction given an expense category becomes a **Refund** with the same amount
- [ ] Debt, Transfer and no category are refused for a correction, each with a reason
- [ ] After the change the row is an ordinary one: an item, people, a shop and the other fields can be added, and its rows in the details are the ordinary ones
- [ ] While it is still a correction, its amount (typed without a sign), date, wallet, tags and note change and the sign is kept
- [ ] An ordinary transaction is refused Correction as its new category
- [ ] A correction is refused as a receipt line
- [ ] The wallet's balance is the same before and after each accepted category change
- [ ] The done-when line "a minus correction can move only to an expense category, and its amount keeps its sign" is proven in the transactions database tests
