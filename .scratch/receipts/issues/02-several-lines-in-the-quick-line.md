# 02: Several lines in the quick line

**What to build:** I can paste a list of lines. Every readable line is saved at once and becomes a row, in order; the unreadable ones stay in the quick line, one under the other, where I fix them and press Enter again. The status line says how many were saved and how many are left. With one line the quick line looks and works as it does today.

Spec: `../spec.md` (Several lines).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The quick line grows with its lines up to a limit, then scrolls; with one line it looks as today
- [x] Pasting text with a line break enters it at once: blank lines are skipped, readable lines are saved in their order, the others stay; pasting text without a line break only inserts it
- [x] One line being typed in the quick line counts as the start of the first pasted line; after lines left from an earlier entering, also a single one not edited since, the pasted lines start on a new line
- [x] Enter with several lines saves all that are readable; a line the database refuses stays too
- [x] The status line says "9 saved, 1 left" with the reason of the first line left
- [x] "Reads as" and the suggestions are for the line with the cursor; taking a suggestion changes that line only
- [x] Up and Down choose a suggestion when there are any, and otherwise move between the lines
- [x] A paste creates no item, person, tag, event or shop
- [x] Lines left in the quick line are still there, with their line breaks, after a restart
- [x] Pure tests cover splitting into saved and left; a page test pastes ten lines with one unreadable and finds nine rows and one line left; the quick line's stories have a case with several lines
