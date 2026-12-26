# 11: The quick line marks the lines that cannot be read

**Type:** grilling

**Status:** resolved

**Blocked by:** `.scratch/forgiving-quick-line/` (pull request #49)

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/50

**The note (2026-12-25):** Line errors like those of CodeMirror: a row that cannot be parsed is marked, so the user notices that this line is going to stay.

**What the code does today**

- The quick line is a plain textarea (`components/quick-line.tsx`). It reads only the line with the cursor (`lineAt` in `logic/several-lines.ts`), and "Reads as" and the reasons under the hint text are for that line alone.
- The other lines are read for the first time on Enter (`enterLines`). Those that cannot be read stay, the message counts them and gives the reason of the first, and its unreadable piece is selected.
- So with 20 pasted lines and a mistake in line 7, "Reads as" can say "ready, Enter saves" for line 20, and nothing points at line 7.
- A line can also be refused only when it is saved, which reading it cannot tell.
- A textarea cannot style single lines. `LastPriceHint` already lies over it with the same edge, padding and line height, and follows its scrolling.

## Answer

Built on the branch `fix/mark-unreadable-lines`: `components/line-marks.tsx` lies over the quick line, and `marksOf`, `staysText` and `lineReader` in `logic/several-lines.ts` hold the rules.

**Decided (grilling of 2026-12-26, in full in a comment on the GitHub issue)**

- A paste of several lines is entered at once, so the marks serve the lines left by an entering and the lines typed with Shift+Enter.
- Marked: a typed line with a piece that cannot be read, or with nothing to save, such as no amount. Never an empty line, a line refused only when it is saved, or a line that creates a new name.
- A piece that cannot be read is marked at once. A line that only lacks something is marked once the cursor is on another line, and at once when an entering left it. One line alone follows the same rules.
- The look: a sign in a gutter at the left, always 1rem wide, and a wavy line under the piece. A layer over the textarea, not CodeMirror.
- The reason is seen by putting the cursor on the line.
- The hint text says how many lines Enter saves and which stay, with a count from four marked lines on. It is the status text a screen reader hears.
- A line is read again only when its own text changes.
