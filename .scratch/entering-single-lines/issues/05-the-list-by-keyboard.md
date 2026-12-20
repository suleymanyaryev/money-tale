# 05: The list, by keyboard

**What to build:** The list on the left becomes the full day-card list. Above it I choose one wallet or all wallets, see the balance, switch months, and see the month's inflow, outflow and net. Day cards show "Today", "Yesterday" or the weekday, and the day's total; rows show their category, note and wallet and the "to finish" mark. I move through the transactions with the keyboard and see each one in the pane. While I add, the list follows the add pane's date.

Spec: `../spec.md` (Screen: the list, phone width; Keyboard). The look is the list of the prototype on `prototype/entering-single-lines`, the same in every variant.

**Blocked by:** 01 (Enter a line and see it land)

**Status:** ready-for-agent

- [ ] The wallet select offers "All wallets" and each active wallet with its balance; one wallet shows its balance in its currency and lists only its transactions
- [ ] All wallets shows the total in the main currency with today's rates, with the existing message for currencies that have no rate
- [ ] Month tabs for the month before last, last month and this month; `[` and `]` step a month, beyond the tabs too
- [ ] The inflow, outflow and net card: in the wallet's currency for one wallet; in the main currency with each transaction's stored rate for all wallets
- [ ] Day cards: day number, "Today", "Yesterday" or the weekday, month and year, and the day's total in the same currency as the card above
- [ ] A row: category icon (a dashed square with none), title (item, else category, else "No category"), a smaller line with the category, note and the wallet when it differs from the chosen one, the amount in red or green, and "to finish"
- [ ] ↑ ↓ and `j` `k` move through transactions across days and show the chosen one in the pane; `n` goes back to the add pane
- [ ] Keys the list owns never reach the section shortcuts
- [ ] While adding, the list shows the add pane's month, scrolls to its day, and highlights a new line where it lands
- [ ] At phone width only the list shows; choosing a row or "Add" opens the pane full screen with a Back button
- [ ] Pure tests cover the day grouping, day totals and month inflow and outflow with several currencies; a page test covers the keys and the wallet choice; stories cover a day card with "to finish", no category and income, in both themes
