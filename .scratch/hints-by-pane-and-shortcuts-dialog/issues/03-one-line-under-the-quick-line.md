# 03: One line under the quick line

**What to build:** One line under the textarea of the quick line holds everything. It starts with the error or the warning of the typed line the cursor is on, and goes on with what the line shows today: the result of Enter, which lines will stay, or the hint. The notice boxes under it are removed. The line has the height of one line and never wraps, so the textarea does not move when an error appears or goes, or when a result is long.

Spec: `.scratch/hints-by-pane-and-shortcuts-dialog/spec.md` (Under the quick line; user stories 41 to 56; scenarios 8 to 10).

- The two parts are joined by " · ".
- First part, by priority: a word that cannot be read, then a warning, then nothing.
- An unreadable word shows as the word as typed, a colon and its short reason. With several, the first in the text shows, followed by "+N more", where N counts only further unreadable words.
- A warning shows only when no word is unreadable. With several, the first shows, followed by "+N more".
- There is no control to open the rest. The wavy underlines in the textarea already mark every unreadable word.
- When the first part is an error, a result of Enter keeps only its count ("Nothing saved", "0 saved, 3 left"). A result with no word to point at stays whole ("Nothing saved. Add an amount").
- The error is red and semi-bold, a warning is in the caution colour, the second part is muted. A refused result is red only when it stands alone.
- The first part is never cut; the second ends with an ellipsis. Only when the first part alone is wider than the line is it cut too.
- "Examples" stays at the end of the row. The line stays the one status text of the quick line.

Two product rules in `docs/planning/feature-scope.md` are reworded to the one line: "Warnings and reasons stand under the hint text below the two", and "with the reason under the hint text".

**Blocked by:** 02 (Short reasons everywhere)

**Status:** resolved

- [x] Type `tea 5 /another` with no category "another": the line under the textarea reads "/another: no category · Enter saves · Shift+Enter a new line · Esc clears the line", and no box appears below it.
- [x] The textarea is at the same place before `/another` is typed, while it is there, and after it is removed.
- [x] Type `tea 5 /mango $bank` with neither known: the line starts "/mango: no category +1 more". Change `/mango` to a category that exists: the line starts "$bank: no wallet", with no "+N more".
- [x] Type `tea 5 #trip #trip`: the line starts "#trip twice, kept once", in the caution colour, followed by the hint.
- [x] Type `tea 5 #trip #trip /another`: the line starts with the error for `/another`, and the warning does not show.
- [x] Press Enter on `tea 5 /another`: the line reads "/another: no category · Nothing saved", with the reason said once.
- [x] Press Enter on `tea` alone: the line reads "Nothing saved. Add an amount", in red.
- [x] With two typed lines of which the second has an unreadable word and the cursor on it, the line starts with that error and goes on with how many lines Enter saves and which will stay.
- [x] In a narrow window the error is whole and the end of the line is cut with an ellipsis; the line stays one line high.
- [x] With the line empty, "Examples" is at the end of the row as before.
- [x] `docs/planning/feature-scope.md` describes the one line.

## Answer

One status line replaces the hint and the notice boxes. It is one line high and never wraps. A story checks that the textarea stays where it is, and the product rules describe the line.

With several warnings, the first is the first in the order the reader checks them (people, tags, then a repeated event or shop), not in the text.
