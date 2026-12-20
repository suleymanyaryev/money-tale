# 04: Show balances and the total at today's rate

**What to build:** A wallet in another currency shows what it is worth in the main currency and the rate used, such as `6,091.80 TMT at 19.5`, and counts in the total. The total uses the **Rate** valid today. A currency with no such rate is left out, and the message leads to the rates in Settings.

Spec: `../spec.md` (Screens, Currencies and money, Today, Where the code lives).

**Blocked by:** 03 (Keep my own rates in Settings)

**Status:** ready-for-agent

- [ ] Wallets in the main currency and in another one show correct balances and a correct total
- [ ] Each converted balance is rounded to whole minor units, and the total is the sum of the values shown
- [ ] The total uses the rate valid today; one that starts later does not count before its date
- [ ] A currency with no rate valid today is left out and named, and its wallets show "no rate"
- [ ] The message has a link that opens the rates in Settings
- [ ] Adding a rate updates the Wallets page without a reload, also in another tab
- [ ] Archived wallets do not count, and a negative total is red
- [ ] The total is a pure function with unit tests: one currency, several, a missing rate, negative balances, rounding
- [ ] `pnpm check` passes
