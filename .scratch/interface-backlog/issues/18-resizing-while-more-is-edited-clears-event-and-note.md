# 18: Resizing the window while More is edited clears the event and the note

**Type:** task

**Category:** bug

**Status:** resolved

**Blocked by:** None

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/53

**What happens (seen in Chrome on 2026-12-25):** Enter `/taxi 40 ^trip ; to the airport` in a wide window, open the row's More cell, make the window narrow enough for Event and Note to fold into More, and press Enter. The row loses its event and its note, with no message, even when nothing was typed.

**What the code does today**

- The text of the open editor is from the wide grid, so it holds no event and no note. `keepGridCell` reads it with the lists of the moment it is kept, where `folded` is true, and a missing `^` and `;` then mean "removed".
- The other way round, from narrow to wide, the untouched text is refused with a reason and nothing is lost.
- By reading only: a transfer loses its note the same way (`logic/transfer-cells.ts`).
- It is older than tickets 13 to 17.
- Ticket 16 had the same mistake with the wallet word. The grid store now keeps `showedWallet` from when the edit began.

**Open**

- What the open editor shows after the fold: the text it was opened with, or the event and note added to it.

## Answer

The open editor keeps the text it was opened with, and that text is read by the width the grid had when the edit began. The grid store keeps it as `startedFolded`, beside `showedWallet`, and a refused text remembers it from its first edit in the same way. `keepGridCell` reads with it, for an ordinary row, a debt and a transfer.

The criteria of the GitHub issue all hold: five tests in `pages/transactions-page.test.tsx` ("a narrow grid", "while More is edited") failed before the fix, and removing `^` or `;` in a narrow grid was tested already. Tried in Chrome on the built app, between 1900 and 1400 px, wide to narrow and narrow to wide, with nothing typed, with `?` typed, and with a transfer: the event and the note stay, and nothing is refused.
