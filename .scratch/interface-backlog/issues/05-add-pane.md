# 05: The add pane: fewer columns, one top row, one wallet select, and what "batch" means

**Type:** grilling

**Category:** enhancement

**Status:** resolved

**Blocked by:** 12 (the date in the top row opens its calendar)

The Wallet column, the wallet card, the Stored column and the "Stored as" column of the details all go, which is one decision about where a line's wallet and stored values are shown. The name of "batch" decides the words of the top row. This is the largest ticket; the parts on "batch" and on "Stored as" can be split off if the grilling gets too long.

Overlaps `.scratch/grid-columns-in-a-narrow-window/issues/01-…`, which the part on columns may settle.

## One wallet select, above the list

**The note (2026-12-25):** The wallet is chosen in two places: above the transactions list, and in the add pane under "Wallet, unless changed on a line". The one above the list is enough; delete the second. The quick line has `$` for a line in another wallet.

**What the code does today**

- They are two different things. Above the list: `useList.walletId`, which wallet's transactions the list shows, "All wallets" by default, kept in memory (`components/list-header.tsx`).
- In the add pane: the setting `rememberedWalletKey`, the wallet of a new line unless the line names one (`utils/add-pane-settings.ts`, `logic/entering-wallet.ts`). Starting a receipt takes it too (`commands.ts`, `startReceipt`).
- The card also shows that wallet's balance, and the "This batch" total is in its currency.

**Decided so far**

- The add-pane select goes.
- A new line's wallet is the wallet the list shows. With "All wallets", it is the last wallet used. "Reads as" always names it.

**Open for grilling**

- "Last used": the last one a line was saved in (also by `$`), or the last one chosen above the list?
- Choosing a wallet above the list now also changes where new lines go. Is that said anywhere on screen besides "Reads as"?
- An open receipt keeps its own wallet on the slip; the list's choice must not change it.
- A search shows matches from every wallet. Which wallet then?
- The currency of the "out" total in the top row (the part on the top of the add pane, below).
- The list's choice is in memory only; after a restart it is "All wallets" again.

## The grid shows fewer columns

**The note (2026-12-25):** Too much is visible in the grid. Size, Per unit and Last can be shown in the details. Item can be narrower, with item and product stacked. The Stored column is not needed; it is obvious already.

**What the code does today**

- Columns: Item, Qty, Unit, Size, Per unit, Last, Amount, Category, Wallet, People, Tags, Event, Note, More, Stored (`logic/cell-value.ts`, widths in `logic/column-looks.ts`, titles in `components/batch-head.tsx`).
- Size and Per unit are editable cells. The Qty cell also takes the whole text (`2 pack (40 item)`), and the details have Quantity and Price per unit rows.
- Last is a read-only hint of the last price (`last-cell.tsx`). The amount cell still proposes it.
- Stored shows the signed amount with its currency, and also the marks "not saved" (an empty row), "not kept" (a refused cell), to finish and refund (`batch-row.tsx:103`).
- The same grid shows the lines of an open receipt, beside the slip.
- Event and Note fold into More in a narrow window.

**Decided so far**

- Gone: Size, Per unit, Last, Stored, and Wallet too (`$` in the quick line covers it).
- Kept: Item with the product stacked under it, Qty, Unit, Amount (with sign and currency), Category, People, Tags, Event, Note, More, and a narrow status cell for the marks.

**Open for grilling**

- With no Wallet cell, how is a row's wallet seen and changed in the grid? In More as `$card`, only in the details, or shown only when it differs from the wallet in use?
- A per-unit price typed in the grid: only through the quick line and the details?
- Where the last price is shown once the column is gone.
- The row height with a stacked product (rows are 40px).
- What the status cell shows, and whether it has a title.
- Transfer and debt rows (`transfer-batch-row.tsx`) use the same columns.

## The top of the add pane is one row

**The note (2026-12-25):** The top section of the grid pane takes too much room. The date steps and the date field can be compact, the wallet select goes. What does "This batch" do, and can it be compact too? Also: a "Clear" button floats in the top right corner of the grid. What is it? It belongs somewhere else.

**What the code does today**

- `components/batch-cards.tsx` draws three cards: "Date for all" (previous and next day, the heading, a native date input, `alt+[` and `alt+]`), the wallet, and "This batch" (the number of saved rows and their money out in the wallet's currency, with a count of rows in another currency left out).
- "Clear" is in the title of the Stored column (`batch-head.tsx:53`), with `alt+c`. `clearBatch` (`utils/batch-actions.ts`) empties the grid. Saved transactions stay saved and listed. Rows not saved yet are thrown away. The buttons of closed receipts go too.
- With a receipt open, the slip takes the place of the cards.

**Decided so far**

- One row: `‹ Thu 24 Dec ›` · `3 lines · 100.00 TMT out` · Clear.
- Clear leaves rows that are not saved yet in the grid.

**Open for grilling**

- What a click on the date opens (see the calendar in 12), and where the `alt+[` `alt+]` hints go.
- Is the "out" total worth its place? It is for checking what was typed against a paper slip.
- Where Clear goes while a receipt is open and the row is replaced by the slip.
- The buttons of closed receipts sit between the cards and the grid today (`closed-receipts.tsx`).
- `prefix 2` with an empty grid lands on the date field today.

## "Batch" gets a clear name and a place in the glossary

**The note (2026-12-25):** I do not fully get the idea of the "batch" in the app.

**What it is today**

- `stores/batch.ts`: the ids of the transactions entered in the add pane since the app started, in the order typed. It is in memory only and is empty after a reload.
- It is not a stored thing. Every row is saved the moment Enter is pressed.
- It exists so that the grid shows what was just typed and can be fixed in place, so that the lines and their total can be checked against paper, so that "repeat the last row" has a row, and so that receipts closed in this sitting can be continued from a button.
- `GLOSSARY.md` does not define it, and lists "batch" as a word to avoid for Selection.
- The word is on screen in "This batch" and in the commands "Add pane: clear the batch" and "Batch: delete the row".

**Decided so far**

- On screen it is called "Just entered", and the glossary gets the term.

**Open for grilling**

- Is "since the app started" the right life for it? Other choices: until Clear, per day, kept over a reload.
- Is the idea worth keeping at all, or should the grid show the day's transactions?
- Whether the code is renamed too (`useBatch`, `batch-grid.tsx`, `batch-row.tsx` and so on) or only the words on screen.

## The details have no "Stored as" column

**The note (2026-12-25):** In the transaction details there is a "Stored as" column. Why is it needed? Remove it.

**What the code does today**

- `components/details-frame.tsx:47` is the column title; it is hidden on phones already.
- The texts come from `storedAs` (`logic/details.ts:113`) and `transferStoredAs` (`logic/transfer-details.ts:143`), passed through `details-row.tsx`, `transfer-details.tsx` and `field-row.tsx`.
- Examples: "expense category", "-100.00 TMT, money out", "1210 thousandths", "worked out, not kept", "1 USD = 19.5 TMT", the currency of the wallet, the dates of the event.

**Decided so far**

- The column goes. The Value cell keeps the money in or out sign, and the rate as "1 USD = 19.5 TMT". The rest is dropped.

**Open for grilling**

- "Price per unit" and "Implied rate" are worked out and cannot be edited. Without "worked out, not kept", how does the row say so?
- The table is at most 720px wide; does it get narrower or does Value take the room?
- The same for transfers and debts.

## Comments

`isTyping` (`src/shared/commands/shortcut.ts`) counts the open calendar as typing, as it does an open select, so this ticket has nothing to do for that. The Alt shortcuts of the Transactions page (`alt+r`, `alt+a`, `alt+c`, `alt+[`, `alt+]`) are all marked `worksWhileTyping`, so they run in an open calendar as in every other field of the page. With the date of the top row in a calendar, decide whether `alt+[` and `alt+]` should still step it while that calendar is open.

> *This was generated by AI during triage.*

Grilled on 2026-12-25 and split into tickets 13 to 17. Ticket 12 was resolved by then.

## Answer

**"Batch"** (ticket 13)

- The idea stays: the grid shows what was typed in this sitting, not the day's transactions.
- Its life stays: in memory, from the start of the app until Clear or a reload.
- It is called **Just entered**, on screen and in `GLOSSARY.md`. The count reads "3 entered", since a **Line** belongs to a **Receipt**.
- The code is renamed to `entered`, first, in a ticket of its own.

**One wallet** (ticket 14)

- The wallet chosen above the list is stored and outlives a reload, "All wallets" too. A restore forgets it.
- A new entry goes to the last single wallet chosen above the list. `$wallet` on a quick line is for that one transaction only.
- A search changes nothing. An open receipt keeps its own wallet.
- The add pane shows no balance, and its wallet key goes.

**The top row** (ticket 15)

- `‹ Thu 24 Dec ›` · wallet in use, as text · `3 entered · 100.00 TMT out` · Clear.
- The date is a button that opens the calendar. The `alt+[` and `alt+]` hints are in the arrows' tooltips, and the keys also work in the open calendar.
- The total stays, in the currency of the wallet in use, with the others counted as "2 in another currency".
- Clear leaves rows that are not saved. With a receipt open the slip replaces the row and no Clear button is shown.
- The closed receipts keep a row of their own. Focus lands on the date button. A narrow row wraps.

**The grid** (ticket 16)

- Gone: Size, Per unit, Last, Wallet, Stored. The product is stacked under the item in a 40px row.
- A row's wallet shows in More as `$name` only when it is not the wallet in use, and is changed there or in the details.
- Size and the price per unit are typed in Qty, the quick line or the details. The last price is proposed by Amount and shown in the details.
- A narrow untitled last cell holds the marks. Transfer and debt rows follow.

**The details** (ticket 17)

- No "Stored as". Value keeps the sign and the rate. Worked-out rows are muted and cannot be edited. The table keeps its width.
