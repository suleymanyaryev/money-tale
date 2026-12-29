# Code consistency, piece 4: small rules

Status: ready-for-agent

Piece 4 of `.scratch/code-consistency/audit.md`: entries 9, 15, 16, 10 and 2, the Delete part of entry 8, and the defect D2. Its "Decisions" section holds, and "The test for every spec" there applies to every part below. This spec takes over GitHub issue #92: each of its acceptance criteria is met by a story below, and its open question is answered in story 31. What the user sees was settled in a grilling on 2026-12-29, and its answers are in this spec. Code layout and import rules: `docs/architecture.md`. Review rules: `CODING_STANDARDS.md`.

## Problem Statement

A few things on screen behave in a way I do not expect, and each comes from a small rule that features follow differently.

- An item, a wallet or a category that cannot be deleted still offers Delete. I press it and only then read why not. A list entry hides the button instead, and a product disables it.
- The palette offers "Move wallet up" for the first wallet, and "New wallet" on a page other than Wallets. Both do nothing.
- "Clear entered", "Date back" and "Date forward" run from another page change the add pane where I cannot see it.
- On Lists, "None, so it can be deleted" can show under "Latest transactions" for a moment before the rows arrive.
- An item can be renamed to a name with `_`, which the app refuses when the item is added.

In the code: the hook of a feature's commands is named in the singular in four features and the plural in three; some commands are registered outside their feature's command file; the settings page builds two features' groups itself, from their stores; a query that has not answered is read as an empty list; the name check is written three times and the check for a free name five times; a merge returns its moves under two names; one query gives a snake-case column; and the same change to a store is written out in several places.

## Solution

Each rule gets one way, and the features that differ move to it.

- **Delete that is not allowed** is a dimmed button with its reason under the button row, on items, the five lists, wallets and categories, as products have it today. Its key does nothing and the palette leaves the command out.
- **Commands** that cannot run are not offered. "New wallet" opens Wallets with an empty form from any page. The three transaction commands go to Transactions first.
- **Loading** shows nothing where the answer will be, never the words for "none".
- **An item's name** is checked the same way when it is added and when it is saved.
- **Settings** looks as today.

## User Stories

### Delete that is not allowed

1. As the user, I want Delete on an item that cannot be deleted to be dimmed, so that I do not press it to learn that it is refused.
2. As the user, I want the reason under the button row in small muted text, in the place the lists show it today, so that I see it without pressing anything.
3. As the user, I want an item with items under it to read "Cannot be deleted while it has items under it."
4. As the user, I want an item with transactions to read "Cannot be deleted while it has transactions. Merge it into another item."
5. As the user, I want an item with products to read "Cannot be deleted while it has products. Move or merge them first."
6. As the user, I want only the first reason that holds, in that order, so that the line stays short.
7. As the user, I want a person, a tag, a shop, an event or a unit that cannot be deleted to show Delete dimmed, where the button was hidden before, with its reason text unchanged.
8. As the user, I want a wallet with transactions to read "Cannot be deleted while it has transactions. Archive it instead."
9. As the user, I want a wallet that is only in the header of a receipt to read "Cannot be deleted while it is in the header of a receipt."
10. As the user, I want a category with categories under it to read "Cannot be deleted while it has categories under it."
11. As the user, I want a category with transactions to read "Cannot be deleted while it has transactions. Merge it into another category."
12. As a keyboard user, I want Tab to skip the dimmed Delete, as it skips a product's.
13. As a keyboard user, I want `prefix x` to do nothing while Delete is not allowed, and the key pill to stay on the button.
14. As the user, I want "Delete item", "Delete wallet", "Delete category" and the Delete of a list entry left out of the palette while the delete is not allowed.
15. As a screen reader user, I want the reason tied to the dimmed button, as a product's is.
16. As the user, I want Delete to become live as soon as the last transaction is moved or deleted, also from another tab, without choosing the row again.
17. As the user, I want Delete on a row that another tab has just used to be refused with the message at the bottom, as today, for the moment before this tab hears of it.
18. As the user, I want Delete dimmed without a reason for the moment before the app knows whether the row is used, so that I cannot press it too early.
19. As the user, I want a row that can be deleted to delete with its Undo as today.
20. As the user, I want Merge, Archive and the other buttons of the row as they are today.
21. As the user, I want a product's Delete as it is today.

### Commands

22. As the user, I want "New wallet" from the palette on any page to open Wallets with an empty form and the cursor in Name.
23. As the user, I want "New wallet" on Wallets, by key or palette, as today.
24. As the user, I want "Move wallet up" left out of the palette when no wallet is chosen, the chosen one is archived or first, or I am on another page; and "Move wallet down" the same, for the last.
25. As the user, I want `Alt+↑` on the first wallet and `Alt+↓` on the last to do nothing, as today.
26. As the user, I want "Clear entered", "Date back" and "Date forward" run from another page to open Transactions and then act, as the other transaction commands do.
27. As the user, I want those three on Transactions as today, with the filters of the page kept.
28. As the user, I want "New category" as today, also from another page.
29. As the user, I want the theme commands, "Exit profile", the update command, the commands of the profile choice and "Open details" in the palette where they are today, doing what they do today.
30. As the user, I want every title, key and group in the palette and the dialog of the keys as today.

### An item's name

31. As the user, I want an item renamed to `white_bread` to be refused with "An item name cannot have _ in it. Use a space." at the name field, with nothing saved and the cursor still in Name. An item that already has `_` in its name works as before, and gets the same refusal on its next save, also when only its parent was changed.
32. As the user, I want the refusal to go away when I change a field, as every refusal of the form does.
33. As the user, I want an item added with `_` in its name refused as today.

### Loading

34. As the user, I want "Latest transactions" of a list entry to show its heading at once and nothing under it until the rows have loaded, so that "None" never shows first.
35. As the user, I want "None" and "None, so it can be deleted" as today once the rows have loaded and there are none.
36. As the user, I want the debts of a person, the receipts and the grid to show nothing they do not show today while they load.

### Settings

37. As the user, I want Settings to show Main currency, Rates, Theme, Backup, Your data, App, Keyboard shortcuts and, on a phone, Profile, in this order, with the same rows, texts and look as today.
38. As the user, I want a failed theme save and "Ask again" for storage to act as today.

### Undo of a merge

39. As the user, I want Undo after merging a category, an item, a product, a unit, a person, a tag, a shop or an event to bring back the row and everything that was moved, as today.

### What I see in the code

40. As the developer, I want every feature's command hook named `use<Folder>Commands`, so that I can guess it.
41. As the developer, I want every command of a feature registered in its command file, so that I find them in one place.
42. As the developer, I want a command that cannot run to say so with `usable` and never to return early in `run`, so that the palette and the key agree with what happens.
43. As the developer, I want one pure `whyNotDelete` per feature that the button, its reason and the command all read, so that the three cannot disagree.
44. As the developer, I want the settings page to mount a group from each feature and to read no feature's store.
45. As the developer, I want a query that has not answered to stay `undefined` until the place that shows it, so that loading and "none" are told apart.
46. As the developer, I want one check of a name and one check that a name is free in `src/db`.
47. As the developer, I want every merge to return `{ row, move }` and every query to give camelCase columns.
48. As the developer, I want a change to a store that is written in more than one place to be one named function.
49. As an agent that adds an entity or a page with a list and a pane, I want a recipe skill that names the reference files.
50. As a reviewer, I want the rules that no tool checks in `CODING_STANDARDS.md`.

## Implementation Decisions

### Delete that is not allowed

- Each of items, lists, wallets and categories has a pure `whyNotDelete` in its `logic`: it takes what is known of the row's uses and returns the reason, or `undefined` when the row can be deleted. The lists have it already, and it is the model.
- The action bar disables Delete with the native attribute and shows the reason under the button row, tied to the button with `aria-describedby`, as the products table does. The lists stop hiding the button.
- The command's `usable` reads the same function.
- **Where the uses come from.** The lists and the products carry a count on their rows already. Items, wallets and categories get one small live query for the uses of the chosen row only (whether it has transactions, and for an item whether it has products, for a wallet whether a receipt header has it). The pane and the command hook both read it. The queries of all items, wallets and categories, which many places watch, are not widened. Children are known from the loaded rows, as today.
- While that query has not answered, Delete is disabled with no reason and the command is not usable.
- The refusals in `src/db` stay, with their texts, for a tab that has not yet heard of a use.
- An archived wallet or category shows the buttons it shows today.
- No shared component: the button and the line are four lines in each action bar, and the bars differ in their other buttons.

### Commands

- **Names.** `use<Folder>Commands` for the hook that the app shell mounts: wallets, categories, items and currencies take the plural of their folder, and the hook of "Exit profile" becomes the one of `profiles`. A hook for another screen (the profile choice, and the Exit key of a screen that stands in place of the shell) keeps a name that says which.
- **`usable`, never a guard.** The wallet commands for new, up and down, and "New category", lose the early return in `run`. Up and down are usable on Wallets with an active wallet chosen that is not first, or not last. A command that is left out of its list by a condition (the update command, "Open details", "Ask again") stays in the list with `usable`. None of these has a key, or its key is listed today, so the dialog of the keys does not change. A guard in `run` that only repeats `usable` for the type checker goes too.
- **"New wallet"** goes to its page first, as "New category" does, and is always usable.
- **"Clear entered", "Date back" and "Date forward"** go to the list first, through the same step as the other transaction commands, which keeps the filters when the page is already open.
- **In the command file.** The theme commands move from the app shell to a command file of the `theme` feature. The update command moves from its component to the command file of `pwa`. The three commands of the profile choice move from their component to the command file of `profiles`, as a hook that the component calls with its handlers, since that screen stands outside the app shell. The app shell keeps the commands of the app itself: navigation, the sidebar and the panes.
- Titles stay.

### An item's name (D2)

- Saving an item checks the name with the same function as adding one.
- The item form's check in `logic` refuses `_` too, so the reason shows at the name field before anything is written. The text is the one `src/db` gives.
- The check runs on every save, with no special case for a name that was not changed.

### Loading

- A live read is `undefined` until it has answered, and is passed on as that. `?? []` is written only where the list is used for a computation whose result does not show (such as a command's `usable`), never on the way to something drawn.
- "Latest transactions" takes `undefined` and draws only its heading. The line "None, so it can be deleted" needs the answer, so it waits too.
- Every other place found by the search (the debts of a person, the receipts by id, the purchases behind a price, the add pane's rows, the lists handed to the transaction readers) is walked by the ticket. One that can draw the words for "none", or a wrong value, before the answer is changed; one that only draws its rows a moment later is named there as staying.
- No "Loading…" text and no skeleton.

### Settings

- `theme` exports its Theme group, with the radio buttons and the busy state it has today. It keeps its `fieldset`, as Main currency does: the look stays.
- `pwa` exports one component with the "Your data" and "App" groups, which stand next to each other today, including the two rows that do not come from its stores (when the data was first stored, and the version). It stops exporting its two stores and the function that asks for persistent storage.
- The settings page mounts the groups, the row of the keyboard shortcuts and, on a phone, the profile group. It reads no store of another feature.

### `src/db`

- **One check of a name.** Only one function is named `checkedName`: the one of the named lists, which trims, refuses an empty name and refuses `_`. Saving an item uses it, as adding one does. A product's check accepts `_` today and a unit's has its own rule for one word; what they refuse does not change, so each keeps its own few lines under a name of its own.
- **One check that a name is free.** Only one function is named `assertNameFree`: the one of the named lists, which takes the table and the noun. Wallets and units use it in place of their own copy, with the same refusal text. The check of items and products looks in two tables, and the one of categories looks within a kind and a parent and tells an archived clash apart: both do more, stay, and get a name of their own. All five already stand on one `assertUnique`.
- **Merge** returns `{ row, move }` in every entity, and the undo of each merge takes it under the name `move`. Items, products and categories do already; the named lists and the units return and take `moved`, and change.
- **The categories query** gives `parentId`. Every reader in the features follows.
- Wallets, categories and rates keep their single save function. Nothing else in `src/db` moves.
- No table or column changes.

### Stores

- A `setState` with the same change in more than one place becomes one named function in the feature's `utils`, and the places call it. Found today: the month reset of the list (7), closing the phone pane (5), the focus of the details off (3) and on (2), the reset of the details (2), closing the search form (2), ending the grid's edit (2) and the search line's start (2). The ticket searches again.
- A change written once stays where it is. No lint rule.
- The sentence in `docs/architecture.md` that says the functions that change a store live in `utils` is changed to say this.

### Lint

None. The audit's lint rules landed with pieces 1 and 2.

### Documents

- `docs/architecture.md`: the sentence on stores; the hook name of a feature's commands and that all of a feature's commands are in its command file; that every feature exports its group for Settings; `whyNotDelete`.
- `CODING_STANDARDS.md`: `undefined` while loading; `usable` for a command, never a guard in `run`; a disabled button with its reason for a delete that is not allowed; one function for a repeated store change; a new text is a sentence with a capital and a full stop.
- Two recipe skills, written last with the skill `writing-for-agents`, each naming its reference files with no code pasted in: "add an entity" (the named lists in `src/db`) and "add a page with a list and a pane" (the wallets feature, with the shared parts of piece 3).
- No change to `GLOSSARY.md` and no ADR.

### Tabs

Nothing new is stored. Whether a row is used is read live, so a use added or removed in another tab changes the button and its reason here. For the moment between, the database refuses, as today. An item renamed with `_` in a tab that runs the older code is still refused on its next save here.

## Testing Decisions

A good test here presses the key or the button a user would and checks what then shows, what is disabled and what the palette offers. It does not check which function was called.

- **`whyNotDelete`, as unit tests** in each feature's `logic`: each reason, their order, and `undefined`. Prior art: the test of the lists' entries.
- **Delete, at the pane.** The present pane tests of items, lists, wallets and categories each gain: a used row shows Delete disabled, described by its reason; an unused row deletes. The lists' test that the button is hidden is rewritten. Stories of each pane gain the used state, and `pnpm story:shot` pictures are read in both themes.
- **Commands, at the hook.** Each feature's command hook is mounted in a test router and the usable commands are read from the command store, as the test of the pwa commands does. New: "New wallet" from another path ends on Wallets with the new form asked for; up and down are not usable for the first and last wallet; the three transaction commands navigate first; each Delete command is not usable for a used row. The moved commands (theme, update, profile choice) are checked to be registered and to run.
- **The item's name.** A unit test of the form's check, an integration test on real SQLite that saving refuses `_` (also for a stored name that already has it), and the pane test that the reason shows at the name field.
- **Loading.** A component test of "Latest transactions" with `undefined`: the heading, and no "None".
- **Settings.** The present test of the settings page passes with no change to what it expects. A picture of the page before and after must not differ.
- **`src/db`.** The present integration tests of every merge and its undo, and of every taken name, pass with only the renamed field changed. These are the tests of issue #92's last criterion.
- **Stores.** No new tests: the present ones of the touched utils and pages pass unchanged.
- **e2e.** `e2e` is searched for the words that change (the hidden Delete of a list entry, "None"). No new flow.
- Every test passes in both Bun and Vitest.

## Out of Scope

- **A lint rule or a mass move for `setState`**, and a test for the hook names. Cut in the audit's decisions.
- **A shared "disabled Delete" component.** Fails the test: the bars differ, and it would save no code.
- **The Merge button where its command is unusable**, with no reason shown. Not named to change.
- **A use count on every row** of items, wallets and categories. Only the chosen row needs it.
- **The wording of the refusals in `src/db`.** Entry 11 is not scheduled.
- **The titles of commands**, and the keys.
- **`addX` and `saveX`, what they return, `export function`, and reading one row.** The audit's decisions move only the name checks, the merge result and `parentId`.
- **Entries 17 and 18**, and reshaping any reader of `logic` (entry 12).
- **A "Loading…" state** anywhere.
- **Renaming the items that have `_` today.** The user does it when the form asks.

## Further Notes

- **Changelog.** This is a spec, so its tickets add no lines, and the changelog session comes after the last ticket. Candidate lines: Delete is dimmed with its reason on items, lists, wallets and categories; "New wallet" works from every page; commands that would do nothing are no longer offered; an item cannot be renamed to a name with `_`. The "None" that flashed is too small for a line.
- **Where this differs from the audit's words.** The audit names items and lists for the disabled Delete; wallets and categories do the same as items and were added in the grilling. It places the theme commands and "Exit profile" in the app shell: "Exit profile" is in the command file of `profiles` already. It counts three `checkedName` and four `assertNameFree`: there are three and five.
- **Every and no.** Before the tickets are saved, each of these is searched in the code as it is, SQL too, and each hit is changed by a ticket or named as staying: every call that registers commands outside a command file; every `run` that returns early; every command list built with a condition; every `?? []` after a live read; every `parent_id` outside `src/db`; every name check and free-name check in `src/db`; every reader of a merge's result; every read of the pwa stores outside `pwa`; every `setState` whose change is written twice.
- **Not run.** Read from the code and not seen in a browser: that "None" shows before the latest transactions arrive, and what the debts of a person show while they load. The ticket for each walks it first.
- After this piece `/retro` runs, as the audit says. The pull request closes #92 and answers its list.
