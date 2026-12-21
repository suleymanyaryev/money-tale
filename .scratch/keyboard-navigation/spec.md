# Keyboard navigation

Status: ready-for-agent

Outside the milestones, and built before the next one. Product rules: the section "Moving by keyboard" of `docs/planning/feature-scope.md`. Reasons: `docs/adr/0005-navigation-keys-sit-behind-a-prefix.md`. Words in **bold** are defined in `GLOSSARY.md`. Changes what milestones 1 to 5 built for keys; their specs under `.scratch/` describe the keys as they were.

## Problem Statement

The app is meant to be used entirely by keyboard, and today that is unpleasant in three ways.

- A single key does too much. `t`, `w`, `c`, `i`, `l` and `s` open a page, `n` opens a form and `d` deletes a row. When the keyboard is not where I think it is, a word I type leaves the page or deletes a transaction.
- The same keys do nothing while I type. The keyboard is in the quick line or a cell most of the time, so from there I cannot go anywhere without the mouse or a run of Esc and Tab.
- A page has no parts I can name. Getting from the list to the add pane to the quick line is Tab through whatever comes next, and I cannot always tell which part has the keyboard.

## Solution

Navigation works as in tmux. `Ctrl+B` is the **Prefix**; the key after it says where to go or what to start.

- `prefix` and a letter opens a **Page**: `t` Transactions, `w` Wallets, `c` Categories, `i` Items, `l` Lists, `s` Settings.
- Every page is split into numbered **Panes**. `prefix 1`, `prefix 2` and `prefix 3` move to a pane. `prefix Tab` and `prefix Shift+Tab` step to the next and the previous pane.
- `prefix n` starts a new transaction, wallet or category. `prefix d` deletes the chosen transaction or batch row. `prefix u` undoes.
- While the app is armed it shows a number in the corner of each pane, a letter beside each page in the navigation, and a strip with the actions of the page. Nothing has to be remembered.
- The prefix works the same inside a text field.
- A key pressed alone never changes data and never opens a page. It only moves inside the active pane, starts an edit or cancels one.
- Tab moves through the controls of the active pane and stays in it.
- One pane is always active, and it is always marked.

## User Stories

The prefix:

1. As the user, I want `Ctrl+B` to arm the app, so that the next key is read as a navigation key and not typed.
2. As the user, I want the armed state to last for exactly one key, so that I am back to normal keys without doing anything.
3. As the user, I want the armed state to wait as long as I need, so that I can read the hints before I press the second key.
4. As the user, I want Esc to cancel the armed state, so that I can change my mind.
5. As the user, I want a second `Ctrl+B` to cancel the armed state, so that pressing it twice by mistake does no harm.
6. As the user, I want a key with no meaning to cancel the armed state and be swallowed, so that a wrong key neither acts nor types a letter.
7. As the user, I want the armed state cancelled when the window loses focus, so that I do not come back to an app that eats my next key.
8. As the user, I want the second key to count whether or not Ctrl is still held, so that a slow finger on Ctrl does not break the shortcut.
9. As the user, I want Shift, Ctrl, Alt and Cmd pressed on their own to leave the app armed, so that I can release Ctrl or hold Shift for `Shift+Tab`.
10. As the user, I want the prefix to work while I type in the quick line, a cell or a form field, so that I can leave from anywhere.
11. As the user, I want the prefix keys to work in the Russian layout by key position, so that I do not have to switch layout to navigate.
12. As the user, I want the prefix to do nothing while the command palette is open, so that the palette keeps the keyboard.
13. As the user, I want `Cmd+K` pressed while armed to cancel the armed state and open the palette, so that the palette is always one press away.

Pages:

14. As the user, I want `prefix t`, `w`, `c`, `i`, `l` and `s` to open Transactions, Wallets, Categories, Items, Lists and Settings, so that I reach any page in two presses.
15. As the user, I want the keyboard to be in pane 1 of the page I opened, on the row I was on last or the first row, so that I can act at once.
16. As the user, I want the letter of the page I am already on to move to its pane 1, so that the key always ends in the same place.
17. As the user, I want Transactions with nothing remembered to still start in the quick line, so that the day's entering starts as it does today.
18. As the user, I want `prefix p`, `e`, `g` and `o` on the Lists page to open People, Events, Tags and Shops, so that the four lists are as close as the pages.
19. As the user, I want a plain letter to never open a page, so that typing in the wrong place cannot take me away.

Panes:

20. As the user, I want every page split into numbered panes, so that I can name the part I want.
21. As the user, I want `prefix 1` on Transactions to move to the list, on the row I left, so that I am back where I was.
22. As the user, I want `prefix 2` on Transactions to move to the batch grid while I add, and to the fields while a transaction is open, so that 2 is always the right-hand pane.
23. As the user, I want `prefix 2` with an empty batch to land on the date field, so that the key still goes somewhere useful.
24. As the user, I want `prefix 3` on Transactions to move to the quick line, so that I can type the next line from anywhere on the page.
25. As the user, I want `prefix 3` while a transaction is open to close its details and return to adding, so that I do not need a second key to get back.
26. As the user, I want `prefix 1` and `prefix 2` on Wallets, Categories, Items and each list to move to the list and to the form of the chosen row, so that every page works the same way.
27. As the user, I want pane 2 shown dimmed and its number to do nothing when no row is chosen, so that I can see why nothing happened.
28. As the user, I want Settings to be one pane with no number, so that it has no badge that means nothing.
29. As the user, I want `prefix Tab` to move to the next pane and `prefix Shift+Tab` to the previous one, so that I can step through a page without knowing its numbers.
30. As the user, I want that stepping to wrap at both ends, so that it never stops.
31. As the user, I want that stepping to visit only the panes that are on screen and usable, so that it never opens or closes anything.
32. As the user, I want each pane to remember where the keyboard was in it, so that returning to a pane returns to my place.
33. As the user, I want a cell I was editing to be kept when I leave it with the prefix, so that I do not lose what I typed.
34. As the user, I want half-typed text to stay in the quick line when I leave it, so that I can come back and finish the line.
35. As the user, I want one pane to be active at all times and marked, so that I always know where my keys go.
36. As the user, I want a click inside a pane to make it the active one, so that the mouse and the keyboard agree.
37. As the user, I want my next key to go to the pane that was last active when focus was lost, so that clicking empty space does not strand the keyboard.
38. As the user, I want the keyboard to stay in my pane after an action when that pane still exists, so that saving a form does not move me.
39. As the user, I want the keyboard to move to pane 1 when the pane I was in goes away, so that deleting the open transaction leaves me in the list.

Actions:

40. As the user, I want `prefix n` on Transactions to put me in the quick line, ready to type, so that a new transaction starts in two presses.
41. As the user, I want `prefix n` on Wallets and Categories to open the form for a new one, so that "new" is the same key on every page that has it.
42. As the user, I want `prefix d` to delete the chosen transaction when the list or the details is active, and the selected row when the batch grid is active, so that one key deletes what I am looking at.
43. As the user, I want `prefix u` to undo on every page, so that undo does not depend on where the keyboard is.
44. As the user, I want delete and undo to need the prefix, so that a typed word cannot change my data.
45. As the user, I want archive, merge, bring back and the deletes of the other pages to stay in the command palette, so that rare actions take no keys.
46. As the user, I want `Alt+R`, `Alt+C`, `Alt+[` and `Alt+]` in the add pane and `Alt+↑` and `Alt+↓` on Wallets to work as today, so that what I press many times while typing stays one press.

Keys without the prefix:

47. As the user, I want `j`, `k` and the arrows to move through a list as today, with the details of the chosen transaction showing on the right, so that I can look through a month without leaving the list.
48. As the user, I want `[` and `]` to change the month while the transactions list is active, so that the month stays one key from the list.
49. As the user, I want Enter on a transaction to move into its details, and `h` in the details to move back to the list, so that the most common step between two panes needs no prefix.
50. As the user, I want Enter on a row of the wallets, categories, items and lists pages to move into its form, so that Enter means the same on every list.
51. As the user, I want `l`, `→` and `←` to no longer move between the list and the details, so that only one pair of keys crosses.
52. As the user, I want Esc in the details to do nothing when no field is being edited, so that Esc never moves me to another pane.
53. As the user, I want `n` in the details to do nothing, so that `n` only works behind the prefix.
54. As the user, I want Esc in the batch grid to do nothing when no cell is being edited, so that the grid keeps the keyboard.
55. As the user, I want Enter or Tab on the last field of the last row to keep the edit and stay on that cell, so that the grid does not throw me into the quick line.
56. As the user, I want the arrows to stop at the first and the last row of the grid, and Up on an empty quick line to do nothing, so that the grid and the quick line are separate panes.
57. As the user, I want Esc in the quick line to clear the text and do nothing on an empty line, so that Esc never moves me to the list.
58. As the user, I want `h`, `j`, `k`, `l`, `i`, a digit, Backspace and Enter in the grid, and `j`, `k` and Enter in the details, to work as today, so that moving and editing inside a pane is unchanged.

Tab:

59. As the user, I want Tab to move through the controls of the active pane and wrap at its end, so that Tab never takes me somewhere I did not ask for.
60. As the user, I want Shift+Tab to do the same backwards, so that I can step back.
61. As the user, I want a list or a grid to be one Tab stop, so that Tab steps over it in one press and the arrows move inside it.
62. As the user, I want Tab while editing a cell to keep the edit and go to the next field, as today, so that filling a row is unchanged.
63. As the user, I want Tab in the quick line to take a suggestion and otherwise do nothing, so that the quick line keeps the keyboard.
64. As the user, I want Tab on Settings to walk the whole page and wrap, so that every setting can be reached.

Hints:

65. As the user, I want a number in the corner of each pane while the app is armed, highlighted but quiet, so that I can see which number is which.
66. As the user, I want the letter of each page beside its link while the app is armed, so that I can see the page keys.
67. As the user, I want a strip in the navigation, under the page links, listing the action keys of the page while the app is armed, so that I can see what else I can press.
68. As the user, I want those hints gone when the app is not armed, so that the pages are quieter than today.
69. As the user, I want one permanent `⌃B` hint in the navigation beside the `⌘K` one, so that the prefix can be found.
70. As the user, I want the texts that name a key ("press N to add one", the hint under the details, the hint under the quick line) to say what is now true, so that no hint lies.
71. As the user, I want Settings and the command palette to list every shortcut with its prefix, so that there is one place to look them up.
72. As the user on a phone, I want nothing to change, so that the phone layout stays as it is.

## Implementation Decisions

The prefix and its keys:

- The prefix is `Ctrl+B` on every platform: the Ctrl key itself, not Cmd on a Mac. It is fixed and cannot be changed in the app.
- A command's shortcut can now be a prefix key. The same registry holds the direct shortcuts (`mod+…`, `alt+…`) and the prefix keys, so the palette and Settings list both from one place. A shortcut with no modifier and no prefix can no longer be registered: the type has no form for it.
- Whether the app is armed is interface state in the shared commands topic, beside the state of the palette. The one window listener that handles shortcuts today also arms, runs the second key and cancels.
- While armed, every key press is taken (default prevented, not passed to the page), whether it has a meaning or not. Key presses of Shift, Ctrl, Alt and Cmd alone are ignored and leave the app armed. Repeated key events from a held key are ignored.
- The second key is matched without looking at Ctrl. Letters are matched by key position when the layout is not Latin, as shortcuts are today; so is the `b` of the prefix.
- The prefix does nothing while the palette is open. `Cmd+K` while armed cancels and opens the palette.
- The prefix keys:

  | Key | Where | Does |
  |---|---|---|
  | `t` `w` `c` `i` `l` `s` | everywhere | opens the page and moves to its pane 1 |
  | `1` `2` `3` | the page that has the pane | moves to the pane |
  | `Tab`, `Shift+Tab` | everywhere | next and previous pane |
  | `n` | Transactions, Wallets, Categories | new |
  | `d` | Transactions | deletes the chosen transaction or the selected batch row |
  | `u` | everywhere, when there is something to undo | undo |
  | `p` `e` `g` `o` | Lists | People, Events, Tags, Shops |

- "Add transactions" keeps working from the palette on any page: it opens Transactions and lands in the quick line. Its prefix key works on Transactions only, as `n` means "new wallet" on Wallets.
- `prefix d` acts by the active pane: the chosen transaction for pane 1 and for the details, the selected row for the batch grid, nothing for the quick line.
- The page letters are reserved on every page. A page action never uses `t`, `w`, `c`, `i`, `l` or `s`.

Panes:

- A pane is a shared building block that knows no feature, so it lives in the shared code and each page wraps its parts in it. A pane has a number (or none, for Settings), a name, whether it can be used now, and a way to take the keyboard.
- The pane map:

  | Page | 1 | 2 | 3 |
  |---|---|---|---|
  | Transactions | the list, with the wallet filter and the month buttons | the add pane without the quick line (date, wallet, batch grid), or the details | the quick line |
  | Wallets, Categories, Items, each list | the list, with what stands above it (New, the kind tabs, the archived ones) | the form of the chosen row, with its actions | |
  | Settings | the whole page, with no number | | |

- Correction from the build: a pane has no name. Nothing reads one, so it was left out.
- The list tabs of the Lists page (People, Events, Tags, Shops) are in no pane. They are reached by their prefix keys or the mouse.
- Taking the keyboard: a pane goes back to the element that had focus in it last. When that element is gone or the pane was never used, it goes to its own starting place: the chosen or first row of a list, the selected cell of the batch grid or the date field when the batch is empty, the current field of the details, the first field of a form, the quick line's input.
- Leaving a pane by the prefix while a cell is being edited keeps the edit, as Tab does, and then moves.
- One pane is always the active one. Focus moving into a pane, by key or by click, makes it active. When focus is on nothing, the next key press first gives the keyboard back to the active pane. Opening a page makes pane 1 active, except that Transactions with no remembered row starts in the quick line.
- When the active pane can no longer be used (its transaction was deleted, its form was closed), pane 1 takes the keyboard. This is the only time focus changes pane without a key that asks for it.
- The active pane is marked at all times. The number badge shows only while armed. Pane 2 with no chosen row shows its badge dimmed, and its number does nothing.
- `prefix Tab` and `prefix Shift+Tab` go through the panes that can be used now, in number order, and wrap. With a transaction open that is 1 and 2; while adding it is 1, 2 and 3.
- Tab and Shift+Tab are handled by the pane: they move through its tabbable controls and wrap. A list or grid stays one stop, as its roving tab stop already makes it. Where a control handles Tab itself (a cell being edited, a suggestion in the quick line), that comes first. In the quick line with no suggestion, Tab does nothing.

Keys without the prefix, by pane:

- Transactions list: `j` `k` and the arrows move and choose; `[` `]` change the month; Enter moves into the details. Removed: `l` and `→` (into the details), `d`, `u`.
- Details: `j` `k` and the arrows move between fields; Enter edits; `h` moves to the list. Removed: Esc and `n` (to adding), `←` (to the list), `d`, `u`. Editing a field is unchanged: Esc cancels, Enter keeps, Tab and Shift+Tab keep and go on.
- Batch grid: moving, `i`, a digit, Backspace and Enter are unchanged. Removed: Esc to the quick line, `d`, `u`, and every step from the grid into the quick line (Down past the last row, Enter after the last row, Tab after the last field). Enter or Tab there keeps the edit and stays on the cell. No key in the grid, Enter, Tab or Down, while editing a cell or not, ever moves the keyboard to the quick line (pane 3); only the prefix does.
- Quick line: Esc clears the text and does nothing on an empty line. Removed: Esc to the list, Up to the last row.
- Lists of wallets, categories, items and the four lists: the arrows as today, and new: Enter moves into the form of the row.
- The panes no longer need to swallow plain letters to hide them from the page shortcuts, as there are none. That code goes.

Hints and texts:

- The key label beside each page link, beside the New and Add buttons and beside the month buttons shows only while armed (the month keys are plain keys of pane 1, so their label can stay; the build decides with the prototype). The navigation gets one permanent `⌃B` hint beside the `⌘K` one.
- While armed, a strip in the navigation, under the page links, lists the action keys that work on this page now.
- A key label for a prefix key reads as the prefix and the key, in the palette and in Settings. Settings also says in one line what the prefix is.
- Rewritten texts: the empty right-hand panes of Wallets and Categories, the hint under the details, the hints under the quick line.
- The look, chosen with the prototype (ticket 01):
  - The number badge is a small tab hanging from the pane's top-right corner, over the pane's edge and not its content: `absolute top-0 right-0 h-3.5 min-w-6 rounded-bl-md border-b border-l px-1.5 text-center text-[11px] leading-3.5 font-semibold border-accent bg-tint text-anchor`, with `pointer-events-none`.
  - A pane that cannot be used shows the same tab dimmed: `border-dashed border-field bg-page text-muted opacity-60` in place of the colours.
  - The active pane is marked by a 3px orange line along its top, drawn over the pane so nothing moves: `pointer-events-none absolute inset-0 shadow-[inset_0_3px_0_0_var(--color-action)]`.
  - The strip is a box in the empty part of the navigation, under the page links: `rounded-xl border border-edge bg-tint px-2.5 py-2`, headed by the prefix label and "then" (`mb-1.5 text-xs text-muted`), and below it a two-column list of key caps and what each does (`grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-1.5 text-[13px]`).
  - The permanent hint is the one ticket 02 built: "Go by key" with the prefix label, in the muted row above "Commands" at the foot of the navigation.
- Nothing here shows or changes below the desktop breakpoint, apart from keys doing what this spec says if a keyboard is attached.

Documents:

- `docs/architecture.md` names the new shared topic and what the commands topic now holds, when the build adds them.
- No table, column or setting changes.

## Testing Decisions

A good test presses keys as the user does and checks where the keyboard is and what changed: which element has focus, which page is open, whether the row is still there. It does not check which store field was set or which function ran.

Three seams, all in use today. No new seam.

1. **The shortcut listener, rendered with made-up commands (main seam for the prefix).** Prior art: the shortcut listener and commands tests of the shared commands topic, and the pure shortcut tests. Covered:
   - the prefix arms, and the next key runs its command and disarms
   - Esc, a second prefix, an unknown key and the window losing focus disarm, and the unknown key is not passed on
   - a modifier pressed alone leaves the app armed
   - the second key with and without Ctrl; a letter in a non-Latin layout
   - the prefix from inside a text field, with nothing typed into it
   - a plain letter with no prefix runs nothing
   - a key bound to one page does nothing on another
   - the palette open: the prefix does nothing; `Cmd+K` while armed
   - direct `mod+` and `alt+` shortcuts unchanged
   - the label of a prefix key
2. **The pages, rendered with the database functions replaced (main seam for panes).** Prior art: the Transactions, Wallets, Categories, Items and Lists page tests, which already mount the commands and the listener beside the page. Covered on Transactions:
   - `prefix 1`, `2`, `3` from each pane and from inside a cell being edited, with the edit kept
   - `prefix 2` with an empty batch; `prefix 3` with a transaction open
   - `prefix Tab` and `Shift+Tab` while adding and with a transaction open
   - a pane takes the keyboard back at the place it was left
   - Tab and Shift+Tab wrap inside each pane; Tab on the last grid field stays
   - Enter into the details and `h` back; `l`, `→`, `←`, Esc and `n` no longer cross
   - the grid and the quick line stop at their edges; Esc on an empty quick line stays
   - typing a word with the list active changes nothing; `prefix d` and `prefix u` by pane
   - deleting the open transaction puts the keyboard in the list
   - the number badges, the page letters and the strip show only while armed

   And on the other pages, once each: `prefix 1` and `2`, pane 2 dimmed with nothing chosen, Enter into the form, `prefix n`, and on Lists the four tab keys.
3. **End to end.** The existing tests press plain keys for pages, new, delete and undo in about fifty places; each becomes the prefix and the key. One new test walks the main flow by keyboard alone in a real browser: open Transactions, type a line, move to the list, into the details and back, delete and undo, open another page; and checks that `Ctrl+B` does not trigger anything of the browser's.

Stories: the pane (active, not active, armed with its number, armed and dimmed), the key label for a prefix key, and the strip.

## Out of Scope

- Choosing another prefix or changing any key in the app.
- A timeout for the armed state, and keys that repeat without pressing the prefix again.
- Prefix keys for archive, merge, bring back, and delete on Wallets, Categories, Items and Lists.
- A prefix form of the month keys.
- The keys of receipts and of accepting a scan (milestones 6 and 12). They follow the rule of this spec and are picked there.
- Search and filter keys (milestone 10).
- Screen reader use. Tab kept inside a pane is accepted as it is.
- The phone layout.

## Further Notes

- Answers taken as given, to correct if wrong: Enter on a row of the wallets, categories, items and lists pages moves into its form (the last question of the grilling, not answered in words), and `←` in the details goes together with `l` and `→`.
- In a browser tab on Windows and Linux, `Ctrl+T`, `Ctrl+W` and `Ctrl+N` belong to the browser, so there Ctrl has to be released before the second key. In any browser tab, Tab pressed with Ctrl still held switches browser tabs. Neither can be changed by the app, and neither applies to the installed app window.
- `Ctrl+B` tried with the prototype (branch `prototype/armed-state`, `pnpm prototype:armed-state`) on macOS in headless Playwright: Chrome 159, Firefox 162 and WebKit 27.2 (Safari's engine). In all three the page receives `Ctrl+B` in a text field and outside one, `preventDefault` keeps it from typing or moving the caret, the second key works with and without Ctrl held, and no tab, window or address change follows. Without the page's handler, `Ctrl+B` in a text field moves the caret one back in Chrome and WebKit, not in Firefox.
- What headless Playwright cannot show: it hands keys to the page, not to the browser's own menus, so shortcuts of the browser window are not tried. Firefox's bookmarks sidebar (`Ctrl+B` on Windows and Linux; `Cmd+B` on a Mac, so not in the way there) and any Safari menu key are untested. Firefox normally lets a page that prevents the default take a key it has not reserved, and its reserved keys are ones like `Ctrl+T`, `Ctrl+W` and `Ctrl+N`, but that is from memory, not tried. Still to try by hand: Firefox on Windows or Linux, and real Safari on a Mac, each once in a text field and once outside one.
- `Ctrl+B` in a text field on a Mac moves the caret one character back. That is lost.
- Order of work: the prototype for the look, then the prefix in the listener with the page keys moved behind it, then panes page by page starting with Transactions, then the hints and texts, then the end-to-end tests.
