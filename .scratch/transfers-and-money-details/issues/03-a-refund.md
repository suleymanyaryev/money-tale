# 03: A refund

**What to build:** Money a shop gives back is typed in the same expense category as the purchase, with `!refund`. The **Refund** raises the wallet's balance and lowers the category's spending. It is never income. Nothing new is stored: a refund is a plus amount in an expense category (ADR 0004). The mark shows in the grid, the day card and the details, where it is set and cleared.

Spec: `../spec.md` (What a row may hold; Database functions: transactions, Sign and Refund refusals; Database functions: receipts; The quick-line reader: `!refund`; The grid; The day cards, Totals; The details pane; user stories 100 to 115).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `juice x1 item 12 !refund ; returned, was expired` stores +12 in the item's expense category, and the wallet's balance is 12 higher (a done-when line)
- [x] `!refund` is refused with an income category (a done-when line) and with no category, typed or filled in; another word after `!` is unreadable
- [x] It works with a category filled in from the item, on a receipt line, and in Commission once that category exists
- [x] A price before discount on a refund has the refund's sign; a quantity and an item are kept
- [x] A refund stays a refund through a change of amount, wallet, date and to another expense category
- [x] A change of a refund's category to an income category or to none is refused with the reason
- [x] Setting the mark on a saved expense turns its amount to plus, and clearing it turns it back
- [x] The total check of a receipt counts a refund line as lowering the sum
- [x] A receipt discount leaves refund lines as they are
- [x] In the month flows and the day totals a refund lowers outflow and is never inflow
- [x] Refunds take no part in the last-price hint
- [x] `!refund` no longer says it comes in milestone 8, and every example receipt line of the feature scope reads as written
- [x] "Reads as" has a Refund row; the stored part of the grid row and the day card row show `refund` beside the plus amount
- [x] The details pane has a Refund row, set and cleared as "to finish" is, and not offered with an income category or none
- [x] The More cell reads and writes `!refund`; a missing `!refund` clears the mark
- [x] Written back as a quick line it has `!refund`, and reads again to the same fields
- [x] Stories: a refund in the day card, the batch grid and the details pane

## Comments

All criteria are met. Choices where the spec is silent:

- One reason is used everywhere, for an income category and for none: "A refund needs an expense category." Another word after `!` says "Only !refund goes after !."
- "Reads as" has the Refund row only when `!refund` is typed, as the Was and Period rows do.
- "Stored as" in the details says `money in, expense category`, or `none`.
- Row queries give `refund` (1 or 0), worked out from the sign and the category's kind. Nothing new is stored.
- A receipt discount never changes a refund line. A percent is taken from the other lines only. A typed paid total includes the refunds, as the paper does, so the total check then shows the typed total (item 6 of "Settled while building").
- A refund line gets no last price at all: no hint or proposed amount in the quick line, and nothing in the grid's Last column.
- "This batch … out" goes down by a refund, as the outflow of the month does.
- "Repeat the last row" does not copy the mark, as it does not copy the price before discount or the period.
