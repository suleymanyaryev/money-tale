# 02: The sidebar folds, and every action has a key that is shown

**Type:** grilling

**Status:** needs-triage

**Blocked by:** None

The sidebar part moves letters that the keys part hands out, so one table of keys settles both.

## The sidebar folds to icons with `prefix b`

**The note (2026-12-25):** The left sidebar can be made small with `prefix b` and is then icons only. The pages can still be opened with the mouse. Debts is bound to `prefix d`.

**What the code does today**

- `src/app/app-shell.tsx`: the sidebar is 204px, from the desktop width up. While the prefix is armed it shows each page's letter and, under the pages, the strip of the other keys (`PrefixStrip`).
- `src/app/sections.ts`: Debts is `prefix b`, because `prefix d` deletes on Transactions (three commands in `features/transactions/commands.ts`: the chosen transaction, the selection, the grid row). The keyboard spec (`.scratch/keyboard-navigation/spec.md:21`) says `prefix d` deletes.
- When two usable commands share a key, the one registered last runs. With Debts on `d`, the key would delete when something can be deleted and open Debts otherwise.

**Decided so far**

- `prefix b` folds and unfolds the sidebar. Debts is `prefix d`. Delete moves to `prefix x`.
- Folded: icons with tooltips. While armed, each icon shows its letter as a small badge, and the strip floats out beside the icon bar. The folded state is remembered on the device.

**Open for grilling**

- The width when folded, and what the logo, "Go by key" and "Commands" become.
- A button to fold with the mouse, and where it is.
- "Remembered on the device": a row in the settings table of the database, as the theme is.
- Every place that names `prefix d` for delete: the hint under the details (`details-frame.tsx`), Settings, the stories, the tests, the docs.

## Keys for each pane and for tabs, shown on the buttons while armed

**The note (2026-12-25):**

- Each pane has its own actions. While a pane is focused it could have its own `prefix` keys. Nothing is settled.
- Prefix keys on all pages, Lists and Categories too: they have tabs that cannot be changed by keyboard.
- While the prefix is armed, every action button shows its key, otherwise nobody knows what to press.

**What the code does today**

- A command has `shortcutPage` and `usable` (`src/shared/commands/commands.ts`). Delete on Transactions is already switched by the active pane through `usable`, so keys per pane need no new machinery.
- Lists tabs have `prefix p`, `e`, `g`, `o`, `n` (`features/lists/utils/lists.ts`), shown only in the sidebar strip while armed. Categories tabs are radio buttons: Left and Right while they have the focus, no prefix key.
- Some buttons show their key while armed (New on Categories, the search box). Most do not.
- Keys taken: `a b c d e f g i l m n o p q r s t u w / \ 1 2 3 tab`. Free: `h j k v x y z 4`–`9 [ ]` (the sidebar part above takes `x`).

**Decided so far**

- `prefix [` and `prefix ]` go to the previous and next tab on Lists and Categories. The letters of Lists stay.
- Every action button that has a key shows it while armed.
- A table of keys per pane is proposed first, for the user to edit. Nothing is built before that.

**Open for grilling**

- The table itself: each page, each pane, its actions (archive, merge, delete, count, settle, forgive, new …) and a key for each.
- The same action gets the same letter on every page.
- Does the strip in the sidebar stay once the buttons show their keys?
- Buttons with no room for a key cap (icon buttons, rows of an action bar).
