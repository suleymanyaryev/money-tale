# 05: The Debts page: who owes what

**What to build:** A new **Page**, Debts, shows the **Debt** with each **Person** whose balance is not zero, per currency and in words, with the totals "Owed to you" and "Owed by you" in the **Main currency**. The same totals stand on the Wallets page as a link to it. The debt is worked out from the debt transactions; nothing is stored for it.

Spec: `../spec.md` (Database functions: debts; The Wallets page; Settled with variant B, 1, 5 and 8; choices 12; user stories 39 to 48 and 52 to 57). The look is variant B of the prototype (branch `prototype/m09-debts`).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] A new debts module in the database layer: a debt transaction counts its original amount in its original currency when filled, otherwise its amount in its wallet's currency; the debt is minus the sum, above zero when the person owes the user
- [ ] The balances query gives one row per person per currency and leaves out rows at zero
- [ ] Money out 500 then money in 200 with Ali gives a debt of 300; a debt in USD and one in TMT with one person are two balances; a repayment in another currency with an original amount lowers the debt by the original amount; `-1950 orig:100usd` is a debt of 100 USD; a balance can cross zero
- [ ] Merging two people adds their balances, and undoing the merge splits them again (a test; the merge itself needs no change)
- [ ] A new feature with its route `/debts`, a section "Debts" in the main navigation after Wallets, and the key `prefix b`, listed in the palette
- [ ] Pane 1 lists the people with a balance, each with its balances in words ("owes you 300.00 TMT", "you owe 100.00 USD"), moved through and chosen by keyboard as the other lists are
- [ ] Above the list, the two totals as two cards: each balance converted with today's rate and rounded on its own; a currency with no rate today is named by the existing missing-rates notice
- [ ] Under the list, one line saying a debt starts with a line such as `/debt @ali -500` in Transactions
- [ ] With no balance at all the page says so in place of the list
- [ ] The Wallets page shows the two totals under the wallets' total as one link to the Debts page, hidden when there is no balance, and not part of the wallets' total
- [ ] Until ticket 06, choosing a person shows their name and balances in words on the right
- [ ] The page is readable at phone width and in both themes
- [ ] Stories: the list with the totals; the Wallets page totals
