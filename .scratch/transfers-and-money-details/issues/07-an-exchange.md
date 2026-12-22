# 07: An exchange

**What to build:** A transfer between wallets of two currencies holds two amounts. I type what arrived, `$usd > $cash 100 = 1950`, or the rate I was told, `$usd > $cash 100 rate:19.5`, and the app works out the other. The rate of the exchange is never stored: it is read from the two amounts and shown beside them.

Spec: `../spec.md` (What a row may hold; Database functions: transfers, Add; The quick-line reader: Amounts of a transfer and Refusals; "Reads as"; The day cards; Further Notes, choices 2 and 3; user stories 18 to 27).

**Blocked by:** 06

**Status:** resolved

- [x] `$usd > $cash 100 = 1950` stores −100.00 USD and +1,950.00 TMT with one `transfer_id`; the amount after `=` takes the to wallet's decimals
- [x] Each half stores the rate list's rate for its date and currency, as any transaction does
- [x] `$usd > $cash 100 rate:19.5` works out 1950 TMT in, and `$cash > $usd 1950 rate:19.5` works out 100 USD in: the rate is always main currency per one unit of the other
- [x] The amount worked out is rounded to whole minor units with a half away from zero, by integer arithmetic on the digits of the rate; built test-first with halves and a rate with many decimals
- [x] An exchange with neither `=` nor `rate:` cannot be saved, with a reason that shows both forms
- [x] Unreadable with the reason: `=` and `rate:` together; `rate:` when neither wallet holds the main currency (type `=`); `=` or `rate:` between wallets of one currency; `=` on a line with no `>`
- [x] The database layer refuses an exchange with no amount in, and unequal amounts in one currency (a done-when line)
- [x] "Reads as" shows Amount out, Amount in and Rate; the amount in says "worked out" when it comes from `rate:`, and the rate when it comes from `=`
- [x] The day card row shows both signed amounts, each in its own currency; a list filtered to either wallet shows that wallet's half and amount
- [x] With all wallets shown the exchange is left out of the totals
- [x] Each wallet's balance moves by its own amount
- [x] Stories: an exchange in the day card; "Reads as" for an exchange from `=` and from `rate:`

## Comments

Choices where the spec is silent:

- With `=` and `rate:` together it is the `rate:` that is marked, wherever it stands, because the two amounts are what is stored.
- When neither wallet holds the main currency, the reason for an exchange with no amount in shows only `= 1950`, as `rate:` is refused there. The rate is then shown per one unit of what left: `1 USD = 0.92 EUR`.
- A rate worked out from the two amounts is rounded to six digits for showing, as the implied rate of an original amount is.
- The amount after `=` may be a sum, as any amount: `= 1900+50`.
- An amount in of zero, typed or rounded to it, counts as none: the line cannot be saved.
- In the day card the amount out stands above the amount in, in the colours of money out and money in, as one wallet's half has them. A same-currency transfer keeps its one plain amount, and "Reads as" keeps its one row Amount.
- The label column of "Reads as" is a little wider, so that Amount out stays on one line.
- A typed `rate:` does not stand in for the rate list: on a day with no rate for the currency, Enter refuses the exchange with the database's reason, as each half stores the list's rate.

For later tickets:

- `amountIn` stands beside `amountOut`: optional in `TransferDraft` (`src/db/transfers.ts`), and `null` in `TransferLine` for one currency. An equal amount in is accepted in one currency.
- `transferFields` has `toCurrency`, `amountIn`, `exchangeRate` and `rateSource`. The last three are missing for one currency.
- `exchangeRate(out, into, mainCurrency)` and `exchangeRateText` in `logic/exchange-rate.ts` give the rate of two unsigned amounts, `{ of, in, rate }`, and `1 USD = 19.5 TMT`.
- `readSlots` gives `=` with its amount as one `Word`, `= 1950`. Pieces of one word that need nothing else of the line are read in `readOneWord`.
