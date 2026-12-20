# One-line entry syntax

Type: grilling
Status: resolved
Blocked by: 03, 04, 06

## Question

What is the one-line shorthand for a transaction, and how does it map to the separate fields?

Separate fields are the base way of entering (decided in "Kinds of labels"). The one-line form is a shorthand over them with its own syntax, in the way the CSS `border` property is a shorthand for the separate border properties. The old habit, `#home-ag #washing-powder x1 3kg pack; Persil`, is only a starting point.

- The grammar: how item, quantity and unit, amount, person, event, tag and note are each written and told apart; which can be left out; the order.
- What the app suggests while typing, and how a value that does not exist yet is created.
- Is the typed line kept, or only the fields?
- Where the shorthand is offered: in the keyboard multi-add grid, on the phone, or both.

Already decided in "Transaction shape": the amount accepts a sum and stores the total. The syntax also has to cover the refund mark, the period (first and last month), a discount, and the "to finish" mark.

From "Wallets, transfers, exchange and corrections": the syntax also has to cover a transfer (from wallet, to wallet, amount, amount in or rate, fee), and on a transaction the original amount with its currency and a changed rate.

From "Products, quantity, units and price history": The syntax must cover quantity, unit and size (`x2 pack (40item)`), picking a product or an item in one place, and typing quantity × price per unit to get the amount. Only the paid amount and the quantity are stored.

From "People and debts": the syntax must cover a debt transaction: category Debt, one person and the direction (out to the person or in from the person).

From "Categories": the category gives the direction, so the syntax needs no sign; the refund mark is valid only with an expense category; a category cannot be created from the line, only picked; a line with no category is money out.

## Answer

Resolved with the user on 2026-12-20. The term Quick line is in `GLOSSARY.md`.

### Where it lives

- The quick line is one input in the entering place, inside a receipt and for single transactions. Enter turns the typed line into a normal row of fields and empties the input.
- The fields stay the base: every row can also be filled and fixed field by field.
- Only the fields are stored. The typed text is thrown away, and a saved transaction is edited in its fields, not as a line.
- No phone version in version 1.
- Several lines pasted or typed at once: each line break is one line, every readable line becomes a row, and the unreadable ones stay in the input, highlighted.

### Markers

There is no separator between fields. A piece ends where the next marker, `name:value` or bare number starts. Frequent fields have a one-character marker, rare fields are `name:value`, and the item has no marker.

| Field | Written as | Example |
|---|---|---|
| Item or product | bare text | `potato`, `persil 3kg` |
| Category | `/` | `/taxi` |
| Person | `@` | `@wife` |
| Tag | `#` | `#bribe` |
| Event | `^` | `^ramadan-2026` |
| Wallet | `$` | `$cash` |
| Quantity | `x` | `x1.21 kg` |
| Amount | bare number | `11.64` |
| Refund mark | `!refund` | |
| "To finish" mark | a lone `?` | `taxi 20 ?` |
| Note | `;` then anything, always last | `; paid at the door` |
| Shop | `shop:` | `shop:ak gaya` |
| Date | `date:` | `date:12-18` |
| Period | `period:` | `period:2026-10`, `period:2026-06..2026-11` |
| Original amount | `orig:` | `orig:50usd` |
| Rate | `rate:` | `rate:19.5` |
| Price before discount | `was:` | `was:25` |
| Transfer fee | `fee:` | `fee:5` |

### Names and suggestions

- A name runs until the next marker or until it is picked from the suggestions, so `labneh cheese x1 pack 32` needs no quotes or dashes.
- Suggestions show while typing and Tab takes the top one. This also settles names that contain a number (`persil 3kg`).
- The bare text searches items and products together.
- A new item, person, tag, event, shop or counted unit is made only by picking "Create ..." in the suggestions. A category can only be picked.

### Order and what may be left out

- Any order, except the note is last. The usual order is item, quantity, amount, the rest, note.
- Because a name runs until the next marker, bare item text typed right after an unpicked name would be read as part of that name. Typing the item first avoids this.
- Only the amount is required. An item fills its last category, so `/` is typed only when there is no item, the item is new, or the category should differ.
- Rows keep the order in which the lines were entered.

### Quantity and amount

- Quantity: `x`, a number, an optional unit, an optional size in brackets: `x2`, `x1.21 kg`, `x2 pack (40 item)`, `x1 bottle (20 l)`. A number with no `x` is never a quantity.
- Amount: a bare number with `.` or `,` as the decimal mark and no thousands separator. A sum works (`20+15+20`).
- `*` in front of the number means price per unit, multiplied by the quantity: `potato x1.21 kg *9.62` stores 11.64.
- Discount on one line: `was:25` gives the price before discount; `-10%` after the amount means the typed amount is the price before discount. The receipt-wide discount is a header field.
- `!refund` is refused with an income category.
- Period is months only, with no season words.

### Debt and transfer

- Debt: `/debt @ali -500` is money out to Ali, `/debt @ali +500` is money in from Ali. This is the only place a sign is typed. Exactly one person is required.
- Transfer: a line with `>` between two wallets, `$cash > $home 520`. For an exchange add the amount in or the rate: `$usd > $cash 100 = 1950` or `$usd > $cash 100 rate:19.5`. A fee is `fee:5`. Only tags and a note may follow.

### A line the app cannot read

- The piece it cannot read is highlighted and Enter does not save until it is fixed or removed. Nothing is guessed and unknown text is never pushed into the note.
- A missing category still saves as "to finish". A missing amount does not save.

### Receipt header

- The header (date, wallet, shop, tags, people, event, printed total, discount) is filled in fields with pickers and has no shorthand.
- On a receipt line, `#` and `@` add to the header's tags and people; `$` and `^` replace the header's wallet and event. A header tag or person is dropped on one line with a minus: `#-home-ag`.

### Example

Receipt lines (header: Home Balance, Ak gaya, home-ag):

```
potato x1.21 kg *9.62
sleepy newborn x2 pack (40 item) 300 -10%
persil 3kg x1 pack 185 was:210
water x1 bottle (20 l) 18 $cash
pepsi x1 bottle 5 @guests
kiwi x0.5 kg 14 /fruits & veggies
juice x1 item 12 !refund ; returned, was expired
```

Single lines:

```
/taxi 20+15+20
/pharmacy @father 86 ; blood pressure pills
/salary @ykjam 9000 period:2026-11
/gifts @sisters 900 orig:50usd ^wife-birthday
/barbershop 40 ?
/debt @ali -500
$usd > $cash 100 = 1950 fee:5 ; exchanged at the bazaar
```

From "Keyboard multi-add grid": when a marker's name is followed by more words, the longest known name wins and the rest is read as the item, so the item need not come first. Enter also takes a suggestion.
