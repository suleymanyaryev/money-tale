# 06: Panes on the other pages

**What to build:** Wallets, Categories, Items and each of the four lists get two numbered **Panes**: 1 the list with what stands above it, 2 the form of the chosen row with its actions. `prefix 1` and `prefix 2` move between them, and so do `prefix Tab` and `prefix Shift+Tab`. With no row chosen, pane 2 shows its number dimmed and the key does nothing. Enter on a row moves into its form. Settings is one pane with no number, and Tab walks the whole page. Opening any of these pages by its prefix key puts the keyboard in pane 1.

Spec: `../spec.md` (Panes, the pane map; user stories 15, 16, 26 to 28, 41, 50, 64, 70; Testing Decisions 2).

**Blocked by:** 03 (Panes on Transactions)

**Status:** resolved

- [x] Wallets, Categories, Items and each list: `prefix 1` moves to the chosen or first row, `prefix 2` to the form of the chosen row, at the place it was left or its first field
- [x] With nothing chosen, pane 2 shows its badge dimmed while armed, `prefix 2` does nothing, and `prefix Tab` skips it
- [x] Enter on a row moves into its form; the arrows work as before
- [x] `prefix n` on Wallets and Categories opens the form for a new one with the keyboard in it
- [x] When the form closes or its row is deleted, pane 1 takes the keyboard; after a save that leaves the form open, the keyboard stays in it
- [x] The tab row of the Lists page is in no pane; `prefix p e g o` still open the lists
- [x] Settings is one pane with no badge
- [x] Opening each page by its prefix key puts the keyboard in pane 1, and so does the key of the page that is already open
- [x] The texts of the empty right-hand panes on Wallets and Categories name the prefix key
- [x] The key labels beside the New buttons show only while armed
- [x] A page test on each page covers `prefix 1` and `2`, the dimmed pane, and Enter into the form

## Comments

Decisions the spec left open, taken in the build:

- The shared pane gained three small things: `number` can be left out (Settings), which shows no badge and takes the keyboard as pane 1, so `prefix 1` on Settings goes to the page; `start` is handed the pane's element; and `moveToPaneOnceShown` lets a key that chooses a row move into pane 2 once its form is drawn.
- `src/shared/panes/list-panes.ts` holds what the four list pages share: pane 1 starts on the chosen row, else the first row, else its first control (New, on an empty Wallets or Categories); pane 2 starts on the first field of the form, or the first button when there is none (Bring back, for an archived row). The phone's Back button is never the start. `enterRow` is Enter on a row.
- Enter on a row no longer clicks it; it chooses the row and moves into its form.
- Settings starts on the page itself, not its first control, so no setting (the main currency select) takes the arrows as the page opens. Tab goes on from the top.
- On Lists, `prefix l` on a tab keeps that tab and moves to pane 1, as the letter of an open page does. Each tab opens in pane 1, so `prefix p e g o` also land on the list.
- "New category" run from the palette on another page opens Categories with the new form, but the keyboard lands in pane 1, as every page opens there. `prefix n` on Categories itself goes into the form.
- After adding a wallet or category the form of the saved row replaces the new one, and the keyboard goes to its first field.
- The e2e test that reached Undo with Tab after a deleted wallet now checks that the list takes the keyboard: Tab stays in the pane (ticket 05), and `prefix u` is not built yet.
- Each row of Wallets, Categories, Items and the lists is still its own Tab stop; this ticket does not make those lists one stop.
