# 08: See and continue saved receipts

**What to build:** I recognise a purchase in the list: a receipt is one row in its day card, with the shop, the number of lines and the paid sum, and folds open to its lines in the paper's order. After closing, this evening's receipts are small buttons above the grid. From such a button, or from the row or any line of an older receipt, I continue the receipt: its slip and all its lines are back, and I add what I forgot.

Spec: `../spec.md` (The add pane: Closed receipts of this batch; The list and the details; Keys and commands). Look: variant D with the day card of variant B.

**Blocked by:** 04 (Tags, people and event on the slip), 06 (The total check)

**Status:** ready-for-agent

- [ ] In a day card a receipt is one row at the place of its earliest line: a receipt icon in an outlined square, the shop (or "Receipt"), an arrow with "8 lines" or "8 lines, open", and the paid sum
- [ ] Unfolded, its lines stand below it by position, indented along a dashed line; the open receipt starts unfolded and the others folded; the choice lasts until the app closes and is not stored
- [ ] The arrows, `j` and `k` stop on the receipt's row and skip the lines of a folded one; Enter or a click folds and unfolds and stays on the row; Enter on a line still moves into its details
- [ ] With the keyboard on a receipt's row the add pane shows, and `prefix d` does nothing
- [ ] A receipt unfolds by itself for a line just entered, selected in the grid or brought back by undo
- [ ] The row tells assistive technology whether it is unfolded
- [ ] With one wallet chosen a receipt shows, counts and adds up only that wallet's lines, and does not show without any
- [ ] With no receipt open, each receipt closed in this batch is a button between the cards and the grid, with shop, number of lines, paid sum and total check; the buttons are Tab stops of pane 2
- [ ] Clearing the batch clears these buttons and the single rows; the receipts stay saved
- [ ] The details of a line have a "Receipt" row with the shop, number of lines and sum, or "none", and a "Continue receipt" button on a receipt line
- [ ] "Continue receipt" is in the command palette only while a receipt's row has the keyboard or a receipt line is chosen in the list or the grid
- [ ] Continuing shows the slip and every line of the receipt; a new line goes to the end; doing so while another receipt is open closes that one
- [ ] Pure tests cover the rows of a day card with folded and unfolded receipts; page tests cover folding by keyboard, unfolding by itself, and continuing from a button, from the details and from the palette; the day card (folded, unfolded, open), the closed receipt's button and the details pane have stories
