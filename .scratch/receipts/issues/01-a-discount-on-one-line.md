# 01: A discount on one line

**What to build:** I can record a reduced price on any line, in a receipt or not. `persil 185 was:210` stores 185 paid and 210 before discount. `sleepy 300 -10%` stores 270 paid and 300 before discount. "Reads as" shows both amounts before I press Enter. I can fix or clear the price before discount later, as `was:` in the More cell or in the details pane. Balances use only the paid amount.

Spec: `../spec.md` (Tables; Database functions: Transactions; The quick-line reader; The list and the details).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `transactions` has the optional column `price_before_discount`, and it is in the released list of the schema test
- [ ] It is stored with the sign of the amount, and flips with it when the category changes kind
- [ ] Adding or changing a transaction refuses a price before discount that is not above the amount, with the reason; it is never cleared silently
- [ ] The reader reads `was:` with one number, and `-10%` and `-12.5%` with an amount; the paid amount is rounded to whole minor units with a half going away from zero
- [ ] Unreadable, each with its reason: `was:` not above the paid amount, a percent of 0 or of 100 and more, `-10%` with no amount, and `was:` together with `-10%`
- [ ] `was:` and `-10%` no longer say they come in milestone 6; `x`, `*` and `!refund` still name their milestones
- [ ] "Reads as" shows the paid amount and the price before discount
- [ ] The More cell reads and shows `was:`, and removing it clears the price; the details pane has a "Before discount" row that can be edited and cleared
- [ ] "As a quick line" includes `was:` and reads back to the same fields
- [ ] Deleting and undoing keeps the price before discount
- [ ] Tests on real SQLite cover the sign, the flip and the refusal; pure tests, written first, cover the reader, the cell and the write-back; the stories of "Reads as" and the details pane have a discounted line
