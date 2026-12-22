# 03: A refund

**What to build:** Money a shop gives back is typed in the same expense category as the purchase, with `!refund`. The **Refund** raises the wallet's balance and lowers the category's spending. It is never income. Nothing new is stored: a refund is a plus amount in an expense category (ADR 0004). The mark shows in the grid, the day card and the details, where it is set and cleared.

Spec: `../spec.md` (What a row may hold; Database functions: transactions, Sign and Refund refusals; Database functions: receipts; The quick-line reader: `!refund`; The grid; The day cards, Totals; The details pane; user stories 100 to 115).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `juice x1 item 12 !refund ; returned, was expired` stores +12 in the item's expense category, and the wallet's balance is 12 higher (a done-when line)
- [ ] `!refund` is refused with an income category (a done-when line) and with no category, typed or filled in; another word after `!` is unreadable
- [ ] It works with a category filled in from the item, on a receipt line, and in Commission once that category exists
- [ ] A price before discount on a refund has the refund's sign; a quantity and an item are kept
- [ ] A refund stays a refund through a change of amount, wallet, date and to another expense category
- [ ] A change of a refund's category to an income category or to none is refused with the reason
- [ ] Setting the mark on a saved expense turns its amount to plus, and clearing it turns it back
- [ ] The total check of a receipt counts a refund line as lowering the sum
- [ ] A receipt discount leaves refund lines as they are
- [ ] In the month flows and the day totals a refund lowers outflow and is never inflow
- [ ] Refunds take no part in the last-price hint
- [ ] `!refund` no longer says it comes in milestone 8, and every example receipt line of the feature scope reads as written
- [ ] "Reads as" has a Refund row; the stored part of the grid row and the day card row show `refund` beside the plus amount
- [ ] The details pane has a Refund row, set and cleared as "to finish" is, and not offered with an income category or none
- [ ] The More cell reads and writes `!refund`; a missing `!refund` clears the mark
- [ ] Written back as a quick line it has `!refund`, and reads again to the same fields
- [ ] Stories: a refund in the day card, the batch grid and the details pane
