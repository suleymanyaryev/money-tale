# Evening session and phone use

Type: grilling
Status: resolved

## Question

What are the user stories for recording money, start to finish?

- The evening session on the laptop: gathering receipts, entering items from a receipt, entering from memory, entering transfers, checking that the balances match the real money.
- Phone use: quick add "before I forget", and whether a rough entry is marked "to finish" so the evening session picks it up. Viewing on the phone is rare and optional in version 1 (no sync).
- Finding and fixing: how a past transaction is found (search, filter by tag, category, wallet, date), edited and deleted.

Source: `docs/old-app/how-i-record-transactions.md`. The test for every story: 4 long receipts are entered in about 15 minutes.

## Answer

Resolved with the user on 2026-12-19. The term Receipt is in `GLOSSARY.md`.

Entering:

- **One place for everything.** Expenses, income and transfers are typed in the same place, by keyboard. The category decides whether money goes in or out, so a minus sign is never typed.
- **A receipt is a group.** The user sets once what its lines share: date, wallet, shop, and tags such as `home-ag`. Then only the lines are typed (category, item, quantity, amount). A line may override the wallet or a tag.
- **From memory.** A spend with no receipt is a single line with no receipt around it. Its date and wallet start as the last ones used.
- **Catching up.** The date stays as set until the user changes it. It does not jump back to today.
- **Receipt total check.** The user may type the printed total; the app shows the difference from the sum of the lines.
- **Nothing is lost.** Each line is saved when it is finished. A half-entered receipt can be reopened and continued.
- **To finish.** A line needs a date, wallet and amount to be saved. With no category it is still saved, marked "to finish", and a filter lists such lines. A line with no amount is not saved.
- **No split payment.** A receipt paid from two wallets is recorded as a transfer first, then the receipt on one wallet.
- **Opening.** The app opens on the day last worked on, with that day's entries, each wallet's balance, and the cursor ready for a new line.

Ending the evening:

- **Balance check.** Optional. The app lists each wallet's balance; the user types the real amount for the wallets counted; for a difference the app offers a correction to confirm. How a correction is stored is for "Wallets, transfers and corrections".

Finding and fixing:

- One list with text search over notes and a filter per field: date range, wallet, category, item, person, event, tag, shop, amount range. Filters combine and the list shows the total of what matches.
- A transaction is edited in place by keyboard.
- Several can be selected and one field changed for all.
- Delete happens at once and can be undone; no confirm dialog.
- A saved receipt can be reopened as a group to add a line or change its shared date, wallet or shop.

Phone:

- Version 1 has no phone quick add and no phone "to finish" mark; both come with sync. The app opens on a phone with its own separate data.
