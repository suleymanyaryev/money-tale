# 02: The whole quick line and "Reads as"

**What to build:** The quick line reads everything this milestone allows, and I see how it reads my line while I type it. Beside the quick line the "Reads as" box shows item, amount, category, wallet, date, note and "to finish", each with where it came from. A piece the app cannot read is marked in red with its reason, and Enter saves nothing until it is fixed. A line with no category is saved, marked "to finish", and counts as money out. Items themselves come in 03: bare text is an unreadable piece here, with a reason saying items come next.

Spec: `../spec.md` (The quick-line reader; Screen: the add pane; Database functions: Transactions). Rules: "Quick line" in `docs/planning/feature-scope.md`.

**Blocked by:** 01 (Enter a line and see it land)

**Status:** ready-for-agent

- [ ] The reader is one pure function, written test-first: text and lists in; pieces with kind, position, reading and reason out; the draft with where each value came from when the line can be saved, otherwise why not
- [ ] `$wallet` sets the wallet of that line only; the wallet at the top does not change
- [ ] Amounts take `.` or `,`, no thousands separator, at most as many decimals as the wallet's currency; a sum stores only its total; a second amount is unreadable
- [ ] A lone `?` marks "to finish"; `;` starts a note that runs to the end
- [ ] `date:12-18` means the latest 18 December not after today, also across a new year; `date:2026-12-18` works; a bad date is unreadable
- [ ] The longest known category or wallet name wins and the rest is left for the item; names ignore letter case
- [ ] Every later-milestone marker of the spec is an unreadable piece naming its milestone; an unknown `name:` is "not a field"; an unknown category says categories are added on the Categories page
- [ ] A line with no category is saved with "to finish" and a minus amount
- [ ] A line dated away from "Date for all" is saved on its own day, and a message names that day
- [ ] The "Reads as" box shows each field with "typed" or "set at the top", and each unreadable piece in red with its reason
- [ ] Enter on a line with an unreadable piece or no amount saves nothing and says why under the quick line; Esc clears the line
- [ ] While the batch is empty and nothing is typed, four example lines show above the quick line
- [ ] Stories cover the "Reads as" box empty, read and unreadable, in both themes
