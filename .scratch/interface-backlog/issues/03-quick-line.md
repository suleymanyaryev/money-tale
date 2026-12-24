# 03: The quick line: what it accepts, and how it and "Reads as" look

**Type:** grilling

**Status:** needs-triage

**Blocked by:** None

The first part changes a written product rule; the second is layout and keys.

## The quick line forgives more

**The note (2026-12-25):** The quick line needs to be more forgiving than it is now. What could we do?

**What the code and the spec say today**

- `docs/planning/feature-scope.md:386`: "Nothing is guessed, and unknown text is never pushed into the note." Loosening the line changes this rule.
- An unknown item, person, tag, event or shop refuses the line until "Create …" is picked from the suggestions (`logic/read-pieces.ts:524` and `readName` below it). A category can only be picked.
- Names match only whole, ignoring case.
- An amount has no thousands separator (`shared/money/money.ts`).
- `=` on a transfer needs a space on each side (`read-pieces.ts:364`).
- One piece that cannot be read stops the whole line.

**Decided so far**

- Enter creates an unknown item, person, tag or shop, and "Reads as" marks it "new". Categories stay pick-only.
- The order of work, most useful first:
  1. Enter creates unknown names.
  2. A unique start of a name matches (`/tax` reads as Taxi).
  3. `1,840.50` and `=` without spaces are accepted.
  4. Enter on a refused line selects the piece that cannot be read.

**Open for grilling**

- Events were not named in the answer: are they created on Enter too?
- A typo then creates a new item silently ("potatto"). Is "new" in "Reads as" enough, or does the first Enter only warn?
- An unknown bare word: new item or new product? Today "Create product …" opens its own small form.
- With `,` as a decimal mark already allowed, is `1,840` one thousand or 1.84?
- A unique start of a name: what when a second name later makes it not unique?
- Which words of `feature-scope.md` change, and the same rules for the grid cells and the "More" cell.

## The quick line takes several lines, beside a two-column "Reads as"

**The note (2026-12-25):**

- The quick line becomes a multiline field. Each line is one transaction. Shift+Enter moves the cursor to the next line.
- "Reads as" is split into two columns; one column takes more height than it should.
- The input and "Reads as" have the same height and look coherent, and the input clearly reads as an input.

**What the code does today**

- The quick line is already a textarea (`components/quick-line.tsx`). It grows to 6 lines (`shownLines`), each line is one transaction (`logic/several-lines.ts`), pasted lines are entered at once, and "Reads as" follows the line with the cursor.
- Missing: Shift+Enter. The Enter branch at `quick-line.tsx:302` takes every Enter and saves.
- "Reads as" is a 280px column of about 14 rows, each with a field, a value and a source (`reads-as.tsx`, `reads-as-row.tsx`).
- Both boxes are `bg-surface` with a thin border, so the input does not stand out.
- Warnings and reasons hang above "Reads as" out of the flow (`reads-as-box.tsx:34`).

**Decided so far**

- Shift+Enter adds a line. Enter saves all lines, as now, and the ones that cannot be read stay.
- The input has a fixed height of 5 lines and then scrolls. "Reads as" has the same height and keeps every row, the empty "—" ones too, so nothing jumps while typing.

**Open for grilling**

- The widths: two columns of "Reads as" need about twice 280px. Half and half?
- 14 or more rows in two columns of 5 lines' height do not fit as they are. Which rows share a line, or does the height grow to fit "Reads as"?
- How the input is told apart: stronger border, a prompt mark, "Reads as" flat on the sunk background.
- The example lines above an empty quick line, the last-price hint inside it, and the suggestions popover with a fixed-height field.
- The hint text under the field, which names Enter and Esc today.
- Phones, where the two stack.
