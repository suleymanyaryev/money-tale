# Wallets, currencies and rates

Status: ready-for-agent

Milestone: `docs/milestones/02-wallets-currencies-and-rates.md`. Product rules: the Wallets, Currencies and rates, and Settings sections of `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`. Words in **bold** are defined in `GLOSSARY.md`.

## Problem Statement

My money is in several places: cash, a bank card, a pot for the home, savings in dollars. Money Tale opens and works offline, but it cannot hold any of that yet. I cannot see how much is in each place, or how much I have altogether.

The total is the hard part, because the places hold different currencies. The official rate is far from the rate I really get, so a total made with it would be wrong. My own rate also changes over time, and I often know the next one before it starts.

## Solution

When I open the app for the first time, it asks one question: what is my **Main currency**? Then it opens the new Wallets page.

On the Wallets page I add each **Wallet** with a name, a currency and an opening balance. The list shows every balance in its own currency and, for other currencies, what it is worth in the main currency and at which **Rate**. The total of all wallets is at the top. I can put the wallets in my own order, archive the ones I no longer use, bring them back, and delete one I made by mistake.

In Settings I keep my own rates. Each currency has a card that says what one unit is worth today, since when, and what it changes to next. The total always uses the rate valid today. When a currency has no rate, the total says that it is left out instead of guessing.

Everything works by keyboard and with no connection.

## User Stories

First start

1. As the user, I want the app to ask for my main currency before anything else, so that every total has a currency from the first day.
2. As the user, I want TMT to be chosen already, so that I can continue with one key.
3. As the user, I want to see the code and the full name of each currency, so that I pick the right one.
4. As the user, I want to be told that the main currency is locked after my first transaction, so that I choose with care.
5. As the user, I want to choose with the arrow keys and Enter, so that I do not need the mouse.
6. As the user, I want to land on the Wallets page after choosing, so that I can add my first wallet at once.
7. As the user, I want the question to appear only once, so that later starts open the app directly.
8. As the user, I want the question even when I open a direct link to another page, so that the app never runs without a main currency.
9. As the user who already used the app before this update, I want to be asked too and to keep my theme, so that the update loses nothing.
10. As the user with two tabs open, I want the answer in one tab to open the app in the other, so that I am not asked twice.
11. As the user, I want to be told when my choice could not be saved, so that I can try again.

Adding and changing wallets

12. As the user, I want to add a wallet with a name, a currency and an opening balance, so that the app knows where my money is.
13. As the user, I want the main currency to be chosen already for a new wallet, so that the common case is quick.
14. As the user, I want to start a new wallet with one key, so that adding several goes fast.
15. As the user, I want to leave the opening balance empty for an empty wallet, so that I do not type a zero.
16. As the user, I want to type a negative opening balance, so that an overdrawn card is recorded as it is.
17. As the user, I want to type decimals with a dot or a comma, so that either habit works.
18. As the user, I want an amount the app cannot read to be refused with a reason, so that no wrong number is saved silently.
19. As the user, I want an amount with more than two decimals to be refused, so that the app never rounds what I typed.
20. As the user, I want to be told when a wallet name is empty or already used, so that I never mix up two wallets.
21. As the user, I want names compared without regard to upper and lower case, also in Turkmen and Russian, so that "Наличные" and "наличные" are one name.
22. As the user, I want to rename a wallet, so that its name stays right.
23. As the user, I want to correct the opening balance, so that a typing mistake can be fixed.
24. As the user, I want to change a wallet's currency while it has no transactions, so that a wrong choice can be fixed.
25. As the user, I want to read what the opening balance means beside its field, so that I type the right number.

Seeing balances

26. As the user, I want to see each wallet's balance in its own currency, so that I can compare it with the real money.
27. As the user, I want to see what a wallet in another currency is worth in the main currency, and the rate used, so that I can follow the total.
28. As the user, I want to see the total of all wallets in the main currency, so that I know what I have.
29. As the user, I want negative balances in red with a minus sign, so that I notice them.
30. As the user, I want the total to use the rate valid today, so that it is what my money is worth now.
31. As the user, I want to be told which currencies are left out of the total because they have no rate, so that I do not trust an incomplete number.
32. As the user, I want to go from that message to the rates, so that I can fix it at once.
33. As the user, I want a clear message and a way to begin when I have no wallets, so that the empty page is not a dead end.
34. As the user, I want the converted balances I see to add up to the total I see, so that I can check it by hand.
35. As the user with two tabs open, I want a change in one to show in the other, so that both are right.

Order

36. As the user, I want to move a wallet up and down in the list, so that the ones I use most come first.
37. As the user, I want to do that from the keyboard, so that I can order the list quickly.
38. As the user, I want the order to survive a restart, so that I set it once.
39. As the user, I want a new wallet to appear last, so that my order does not change by itself.

Archiving and deleting

40. As the user, I want to archive a wallet I no longer use, so that it leaves my list and keeps its history.
41. As the user, I want archiving to be refused while the balance is not zero, with the reason, so that no money disappears from the total.
42. As the user, I want to find archived wallets in a folded section, so that they are out of the way but not lost.
43. As the user, I want to bring an archived wallet back, so that I can use it again with everything it had.
44. As the user, I want to delete a wallet I made by mistake, so that it does not stay forever.
45. As the user, I want to undo a delete or an archive right after it, so that a wrong key costs nothing.
46. As the user, I want no confirm dialog before a delete, so that nothing slows me down.

Rates

47. As the user, I want to enter my own rate for a currency, so that totals use what I really get.
48. As the user, I want each rate to have a start date, so that old and new rates do not mix.
49. As the user, I want the start date to be today already, so that the common case is quick.
50. As the user, I want to enter a rate that starts later, so that it takes over on that date and not before.
51. As the user, I want each currency to say in words what one unit is worth, since when, and what it changes to next, so that I understand it at a glance.
52. As the user, I want to see all earlier and later rates of a currency, so that I can check them.
53. As the user, I want to correct today's rate by entering it again with the same date, so that I do not have to delete it first.
54. As the user, I want to delete a rate and undo that, so that mistakes are easy to fix.
55. As the user, I want the currencies of my wallets shown first, so that I see what needs a rate.
56. As the user, I want to add a rate for a currency I have no wallet in, so that I can prepare it.
57. As the user, I want a rate of zero, a negative rate or plain text to be refused, so that totals cannot break.
58. As the user, I want no field for a rate of the main currency itself, so that I cannot enter nonsense.

Main currency in Settings

59. As the user, I want to see my main currency in Settings, so that I know what totals are in.
60. As the user, I want to change it while I have no rates, so that a wrong first choice can be fixed.
61. As the user, I want to be told why it is locked and what to do, so that I am not stuck.

Everywhere

62. As the user, I want all of this to work with the network off, so that I can record anywhere.
63. As the user, I want every action to work by keyboard, with its shortcut listed in the command palette and in Settings, so that I can learn them.
64. As the user, I want the pages readable on my phone, so that I can look at a balance.
65. As the user, I want it to look right in light and dark, so that my eyes do not tire.

## Implementation Decisions

### Screens

The look was chosen from a prototype with three variants. It is on the branch `prototype/wallets-currencies-and-rates`: run the dev server and open `/prototype-wallets`. The choice: the first start of variant A, the Wallets page of variant B, the rates of variant C. The prototype shows the layout only. Its code is not to be copied; it has no validation, tests or storage.

- **First start.** A page of its own with no sidebar: a heading, one sentence, the seven currencies as a list of radio rows with TMT chosen and focused, and one button, "Continue with TMT". It asks for nothing else.
- **Wallets page.** A new section with the shortcut `w`, between Transactions and Settings. It has the same two panes as the Transactions page.
  - Left: the title, a "New" button with the shortcut `n`, the total, the message about missing rates, the list, and the folded archived wallets.
  - A wallet in another currency shows a second line with its value in the main currency and the rate used, such as `6,091.80 TMT at 19.5`, or "no rate". This is the one addition to variant B, taken from variant C.
  - Right: the chosen wallet with its balance, a form for name, currency and opening balance with a Save button, and below it Move up, Move down, Archive and Delete. For "New" the same form is empty. An archived wallet shows only its name and "Bring back".
  - On a phone one pane shows at a time, with a button back to the list.
- **Settings.** Main currency and Rates come first, above Theme.
  - A card per currency that has a rate or is used by a wallet: "1 USD = 19.5 TMT", "Since 1 Nov 2026. Changes to 19.8 on 1 Jan 2027.", a "Change rate" button that opens the rate and date fields, and the folded list of all its rates with Delete.
  - A currency with no rate valid today shows its fields open.
  - The remaining currencies are small buttons that open a card.
- The wallet list at the bottom of the sidebar, as in the accepted layout, waits for milestone 4, when choosing a wallet can filter transactions.

### Currencies and money

- The currencies are a fixed list in the app: TMT, USD, EUR, GBP, RUB, TRY and CNY, each with its name and number of decimals. All seven have two.
- Money maths is one pure module in the shared layer: the currency list, reading a typed amount, formatting, and converting with a rate. Both features use it.
- Reading an amount: spaces are ignored, one dot or one comma is the decimal separator, a leading minus is allowed, at most two decimals. An empty opening balance is zero. Anything else is refused and stays in the field with a reason. `1,840` is therefore refused, not read as 1.84 or as 1840.
- The text is turned into minor units without multiplying a decimal number.
- Formatting: thousands grouped with commas, always two decimals, a true minus sign, such as `−1,840.50`.
- A converted balance is rounded to whole minor units per wallet, and the total is the sum of those rounded values, so the list adds up to the total.

### Tables

- Three new local-only tables, exactly as in the data model: `wallets` (without `import_id`, which milestone 15 adds), `rates` and `data_settings`. They are added to the released list in the schema test when this ships.
- No stored data changes, so there is no migration. A database from milestone 1 simply has no main currency and gets the first start question.
- Ids are random UUIDs made on the device. Every wallet and rate gets its created and updated times.

### Database functions

One module per entity: wallets, rates and data settings. Each checks its rules inside the same write transaction as the write, with the existing integrity error.

- **Wallets**
  - A query gives every wallet with its balance, in order. The balance is worked out in that query and is the opening balance for now. Milestone 4 adds the sum of transactions there and nowhere else.
  - Save refuses an empty name and a used one. Names are trimmed. Archived wallets count as using their name.
  - A new wallet gets the next position after the highest one.
  - Moving swaps the positions of two neighbours in the visible list, in one transaction.
  - Archiving refuses a balance other than zero. An archived wallet cannot be edited until it is brought back; it returns to its old place.
  - Delete removes the row. The check "has no transactions", and the lock on a wallet's currency, arrive in milestone 4 with the transactions table.
  - Undoing a delete puts the same row back, with its id, position and times.
- **Rates**
  - A query gives all rates. Another gives, for a date passed in, the rate valid on that date per currency: the row with the latest start date that is not after it.
  - Saving a rate for a currency and start date that already exist replaces the value of that row, so there is one row per pair.
  - A rate must be a number above zero and not for the main currency.
- **Data settings**
  - The main currency can be set when there is none, and changed only while no rates are saved, because every rate is expressed in it. The check for transactions arrives in milestone 4.
- **Unique names.** The existing uniqueness check ignores case for ASCII letters only. The data model asks for names compared without regard to case, and names here are also Turkmen and Russian. The check is changed to compare in code with full Unicode lower case, and its test that documents the ASCII limit changes with it.

### Today

- "Today" is the calendar date on the device, never the UTC date: in Turkmenistan the two differ until 05:00.
- It is always passed into queries and pure functions as a parameter. Only the interface reads the clock.

### Where the code lives

- Two features: **wallets** (the page, its form, its commands, the total) and **currencies** (the first start, the main currency and the rates in Settings). The settings page mounts the two sections from the currencies feature through its public face.
- The total is a pure function: wallets with balances, the rate per currency and the main currency go in; the total, each wallet's value and the currencies left out come out.
- The first start sits between the database gate and the app shell, so no page has to handle a missing main currency. It reads the main currency live, shows nothing until the answer is known, and does not flash on a normal start. The theme saved for the first paint already reaches it without the shell.
- The undo message is one shared component with one small store that holds the text and what to do on undo. It shows the latest message only and goes away after a few seconds. Wallets and rates both use it, and later milestones will too.
- Text fields and selects become shared primitives in the style of the existing button, because both features need them.
- Forms with a Save button use react-hook-form. Their rules stay pure functions in the feature's `logic`, and the form calls them. No validation library is added: zod waits for data that comes from outside the app. (Changed 2026-12-20, ticket 08. It said plain React state before.)

### Keyboard

| Key | Does |
|---|---|
| `w` | opens Wallets |
| `n` | starts a new wallet, on the Wallets page |
| Up, Down | chooses the wallet above or below, in the list |
| Alt + Up, Alt + Down | moves the chosen wallet |
| Enter | saves the form |

- The shortcut system knows single keys and Cmd or Ctrl. It gains Alt, so that moving a wallet is an ordinary command that the palette and Settings list by themselves.
- Archive, bring back and delete of the chosen wallet are palette commands without a shortcut.

## Testing Decisions

A good test here checks what the user or the next milestone can rely on: given these wallets and rates, this is the balance, this is refused, this is the order. It does not check which SQL ran, how components are split, or that a function was called.

The seams, agreed with the user. All three exist already.

1. **Database functions and queries on real SQLite (main seam).** Through the in-memory test database built from the schema, as the settings and integrity tests do today. It needs one addition: reading several rows. Covered here:
   - balances, and the order after adding and moving, including past an archived wallet
   - every refusal: empty or used name (also in Cyrillic and with different case), archiving with money in the wallet, a bad rate, a rate for the main currency, changing the main currency while rates exist
   - the rate valid on a date: before the first one, on the start date, the day before it, between two, with only a later one
   - saving a rate twice for one date leaves one row
   - deleting and undoing gives the same row back
   - the main currency in data settings never touches the device settings
2. **Pure functions.** Reading amounts (dot, comma, minus, spaces, too many decimals, text, empty), formatting, converting with rounding, the total with a missing rate, and the new Alt shortcut. Prior art: the theme logic and shortcut tests.
3. **One Playwright flow, offline.** First start with TMT, a TMT wallet and a USD wallet, the message about the missing rate, a USD rate, the correct total, a move, then a restart of the browser: the order, the balances and the total are still there and the question is not asked again. Prior art: the offline and restart tests of the app shell.

Also:

- The existing Playwright tests start with an empty database, so they now have to answer the first start question.
- Stories, not tests with a mocked database, cover the looks: the text field, the select and the undo message as new primitives, the rate card (current, current with a next one, only a later one, none) and the wallet pane (new, existing, refused value, archived). They run in both themes with accessibility checks.
- The released list in the schema test gets the three tables.

## Out of Scope

- Transactions. A wallet's balance is its opening balance until milestone 4, which also locks the main currency and a wallet's currency and refuses to delete a used wallet
- The wallet list in the sidebar, and filtering by wallet
- Paying in another currency, the original amount, the rate on one transaction, and transfers (milestone 8)
- "Owed to you" and "owed by you" (milestone 9)
- Wallet kinds, fetched rates and more currencies than the seven
- Dragging wallets with the mouse
- Editing a rate's start date. Delete it and add it again
- A first wallet on the first start page

## Further Notes

- Choices the planning documents leave open, accepted by the user on 2026-12-20: the seven currencies; a wallet without a rate is left out of the total with a message; the main currency can change only while no rates are saved; ordering by buttons and keys; deleting wallets and rates with undo.
- Decided while writing this spec and not asked one by one: saving a rate again for the same date replaces it, an archived wallet is read-only, the total rounds per wallet, and names ignore case in every alphabet.
- `GLOSSARY.md` says the main currency "is TMT". With the question at first start it is only TMT by default. That sentence should change with this work.
- The milestone's "Done when" list and the common list in `docs/milestones/README.md` both apply.
