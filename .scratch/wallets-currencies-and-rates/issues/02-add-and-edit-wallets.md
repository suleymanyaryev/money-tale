# 02: Add and edit wallets, and see their balances

**What to build:** A Wallets page, between Transactions and Settings, with the list on the left and the chosen **Wallet** on the right. I add a wallet with a name, a currency and an opening balance, see its balance in the list, and correct any of the three later. The total of the wallets in the main currency is at the top, and a message names the currencies it leaves out because they have no **Rate**. After the first start question the app opens here.

Spec: `../spec.md` (Screens, Currencies and money, Tables, Database functions, Where the code lives, Keyboard). The look is the Wallets page of variant B on the prototype branch.

**Blocked by:** 01 (Choose the main currency at first start)

**Status:** resolved

- [x] `w` opens the page and `n` starts a new wallet; both are in the command palette and in Settings
- [x] Up and Down choose a wallet in the list, and Enter saves the form
- [x] A new wallet starts with the main currency chosen, and appears last in the list
- [x] The opening balance takes a dot or a comma, a leading minus and an empty field (zero)
- [x] An amount with more than two decimals, `1,840` or text is refused with a reason and stays in the field
- [x] An empty name and a used name are refused with a reason. Case is ignored in every alphabet, so "Наличные" and "наличные" are one name, and a wallet can keep its own name when saved
- [x] The existing uniqueness check and its ASCII-only test are changed for this
- [x] Balances are shown in the wallet's currency with two decimals, and negative ones in red with a minus sign
- [x] The balance is worked out in one query and is not stored
- [x] A wallet in another currency shows "no rate", and the total names its currency as left out
- [x] With no wallets the page says so and shows how to begin
- [x] After the first start question the app opens the Wallets page
- [x] A change in one tab shows in another
- [x] Money is read without floating point maths, and the reading and formatting are covered by unit tests
- [x] Tests on real SQLite cover saving, refusing, editing, order of adding and balances. The test database can read several rows
- [x] The text field and the select are shared primitives with stories. The wallet pane has stories for new, existing and a refused value
- [x] On a phone one pane shows at a time, with a way back to the list
- [x] `pnpm check` passes
