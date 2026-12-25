# 11: The quick line marks the lines that cannot be read

**Type:** grilling

**Status:** needs-triage

**Blocked by:** `.scratch/forgiving-quick-line/` (pull request #49)

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/50

**The note (2026-12-25):** Line errors like those of CodeMirror: a row that cannot be parsed is marked, so the user notices that this line is going to stay.

**What the code does today**

- The quick line is a plain textarea (`components/quick-line.tsx`). It reads only the line with the cursor (`lineAt` in `logic/several-lines.ts`), and "Reads as" and the reasons under the hint text are for that line alone.
- The other lines are read for the first time on Enter (`enterLines`). Those that cannot be read stay, the message counts them and gives the reason of the first, and its unreadable piece is selected.
- So with 20 pasted lines and a mistake in line 7, "Reads as" can say "ready, Enter saves" for line 20, and nothing points at line 7.
- A line can also be refused only when it is saved, which reading it cannot tell.
- A textarea cannot style single lines. `LastPriceHint` already lies over it with the same edge, padding and line height, and follows its scrolling.

**Decided so far**

- Every line that cannot be read is marked before Enter, not only the one with the cursor.

**Open for grilling**

- The look: a mark in a gutter at the left, a tinted row, a wavy line under the unreadable piece, or a mix. The quick line is only 18rem wide at its narrowest.
- Does the line being typed get a mark at once, or only when the cursor leaves it? Nearly every line cannot be read until its amount is typed.
- How the reason of a marked line is seen: only by moving the cursor there, on hover, or in a list under the quick line. What a phone and a screen reader get.
- A marked line that is scrolled out of view: is a count needed too ("2 of 20 lines cannot be read")?
- Do lines that will create a new name get a mark of their own? A typo in an item's name is readable and makes a new item.
- With one line only, is a mark needed beside what "Reads as" says?
- A layer over the textarea, or CodeMirror itself: its size, offline use, phones, and the suggestions, last-price hint and keys that would have to move.
- How fast many pasted lines are read again on each key.
