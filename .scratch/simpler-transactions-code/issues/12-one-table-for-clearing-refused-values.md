# 12: One table for clearing refused values

**What to build:** a value that was refused still goes once I set the same value in another cell. Which cells that concerns is written in one table, in place of three functions.

Spec: `../spec.md` ("The slip", last point; user story 32).

**Blocked by:** 11 (The slip saves itself)

**Pull request:** F

**Status:** resolved

- [x] One table says which cells show the same value, for ordinary rows and for transfers
- [x] A refused amount goes when the price per unit sets the amount, and the other way round
- [x] A refused More cell goes when one of the fields it holds is kept. Event and note count only while the grid is folded
- [x] For a transfer, More and the fields it holds clear each other as today
- [x] A refused value that has nothing to do with the change stays
- [x] Each of these has a test, written before the three functions go
- [x] `pnpm check` passes

## Comments

- The table is `logic/same-value.ts`. A new cell that shows a value another cell shows, or that a More cell holds, gets a line there.
- For an ordinary row it goes one way, as before: a kept date, shop or other field of More clears what More refused, but a kept More clears only the event and the note of those it holds, not what the details refused.
