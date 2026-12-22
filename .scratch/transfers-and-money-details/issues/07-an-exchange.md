# 07: An exchange

**What to build:** A transfer between wallets of two currencies holds two amounts. I type what arrived, `$usd > $cash 100 = 1950`, or the rate I was told, `$usd > $cash 100 rate:19.5`, and the app works out the other. The rate of the exchange is never stored: it is read from the two amounts and shown beside them.

Spec: `../spec.md` (What a row may hold; Database functions: transfers, Add; The quick-line reader: Amounts of a transfer and Refusals; "Reads as"; The day cards; Further Notes, choices 2 and 3; user stories 18 to 27).

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] `$usd > $cash 100 = 1950` stores −100.00 USD and +1,950.00 TMT with one `transfer_id`; the amount after `=` takes the to wallet's decimals
- [ ] Each half stores the rate list's rate for its date and currency, as any transaction does
- [ ] `$usd > $cash 100 rate:19.5` works out 1950 TMT in, and `$cash > $usd 1950 rate:19.5` works out 100 USD in: the rate is always main currency per one unit of the other
- [ ] The amount worked out is rounded to whole minor units with a half away from zero, by integer arithmetic on the digits of the rate; built test-first with halves and a rate with many decimals
- [ ] An exchange with neither `=` nor `rate:` cannot be saved, with a reason that shows both forms
- [ ] Unreadable with the reason: `=` and `rate:` together; `rate:` when neither wallet holds the main currency (type `=`); `=` or `rate:` between wallets of one currency; `=` on a line with no `>`
- [ ] The database layer refuses an exchange with no amount in, and unequal amounts in one currency (a done-when line)
- [ ] "Reads as" shows Amount out, Amount in and Rate; the amount in says "worked out" when it comes from `rate:`, and the rate when it comes from `=`
- [ ] The day card row shows both signed amounts, each in its own currency; a list filtered to either wallet shows that wallet's half and amount
- [ ] With all wallets shown the exchange is left out of the totals
- [ ] Each wallet's balance moves by its own amount
- [ ] Stories: an exchange in the day card; "Reads as" for an exchange from `=` and from `rate:`
