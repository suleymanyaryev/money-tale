# 06: Above the list: wallet and Add, search with its hint line, and the balance once

**Type:** grilling

**Status:** needs-triage

**Blocked by:** 04 (the wallet select is the Base UI one)

The same few rows above the transactions list. The wallet select here also decides the wallet of new lines, which is settled in 05.

## The hint under the search box does not move the page

**The note (2026-12-25):** `prefix /` shows a hint just below the search box, and the hint pushes the layout down. Its place should be allowed for in advance.

**What the code does today**

- `src/features/transactions/components/search-line.tsx:186`: the hint "Enter adds · ⇧ Enter replaces · ← filters · Esc list" is `hidden` until the search has the focus, so a row appears.
- Line 165: the reason a word cannot be read is another row that appears.
- The filter chips are a third (line 170). They are content, so they will still add height.

**Decided so far**

- One line under the search box is always reserved, about 20px, and holds either the hint or the reason.

**Open for grilling**

- What the reserved line shows while the search has no focus: nothing, or a dimmed hint.
- A reason longer than one line.
- Phones: the hint is desktop-only today.

## Above the list: wallet and Add first, then search, and the balance once

**The note (2026-12-25):** Above the list there is the search field, the wallet select, the Add button and the balance. The select shows "Cash TMT · -900.00 TMT" and the same balance is right under it, so it is there twice. The balance can be in the open list, not in the chosen value. The wallet and Add row changes places with the search row.

**What the code does today**

- `components/list-header.tsx:41` writes the balance into each `<option>`, and a native select shows that text when closed.
- The big balance under it shows the chosen wallet's balance, or the total of all wallets at today's rates.
- The search line is handed to `transactions-list.tsx` and drawn above the header.

**Decided so far**

- The chosen value shows the name only. The open list shows name and balance. The big balance stays.
- Order: wallet and Add, then search.

**Open for grilling**

- Where the reserved hint line of the search (the part above) and the filter chips sit, now that the balance and the month tabs come after the search.
- The select is as narrow as its text today; with names only, does it take the row?
- This select now also decides the wallet of new lines (05). Does its label say so?
