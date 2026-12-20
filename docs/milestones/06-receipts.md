# 6. Receipts

**Goal:** enter a long paper receipt quickly, with what its lines share typed once.

## Stories

- I start a receipt with one key, type its lines, and close it with the same key.
- I can group the lines of one purchase in a **Receipt** and set its date, wallet, shop, tags, people and event once.
- I can change one line's wallet, tags, people or event without changing the others.
- I can type the printed total and see the difference from the sum of my lines.
- I can type a discount once for the whole receipt.
- I can reopen a saved receipt to add a line or change what the lines share.
- I can take a line out of a receipt, or add a single transaction to one.
- I can repeat the last row with a new amount.
- I can paste several lines at once.

## Rules

[Receipts](../planning/feature-scope.md#receipts), the receipt parts of [The entering place](../planning/feature-scope.md#the-entering-place), and "On a receipt line" in [Quick line](../planning/feature-scope.md#quick-line).

Every discount is here, because a receipt discount lives on as each line's price before discount: the header discount, `was:` and `-10%` on one line.

## Not included

- Quantity on a line (milestone 7). "Repeat the last row" then also asks for the quantity
- Scanning a receipt and its photo (milestone 12)
- A receipt paid from two wallets. The user transfers first (milestone 8) and enters it on one wallet

## Done when

- [ ] A receipt of twenty lines can be entered and closed without the mouse
- [ ] Every line stores its own date, wallet, shop, event, people and tags
- [ ] Changing the header's wallet changes the lines that had the old wallet and leaves a line with its own wallet alone
- [ ] `#-home-ag` drops the header's tag on one line
- [ ] The footer shows the number of lines, the paid sum, the printed total and the difference, and the receipt can be closed while they differ
- [ ] A discount typed as a percent or as the paid total is spread over the lines, and the lines add up exactly to the paid total
- [ ] A line taken out keeps its date, wallet and shop, and a receipt with no lines left disappears
- [ ] Ten pasted lines with one unreadable line make nine rows and leave that line in the quick line
- [ ] The open receipt is still open after the app is closed and opened

## Tables released

| Table | Columns |
|---|---|
| `receipts` | `date`, `wallet_id`, `shop_id`, `event_id`, `printed_total`, `note`, `created_at`, `updated_at` |
| `receipt_people` | `receipt_id`, `person_id` |
| `receipt_tags` | `receipt_id`, `tag_id` |
| `transactions` (added) | `receipt_id`, `position`, `price_before_discount` |

Device setting added: the open receipt.
