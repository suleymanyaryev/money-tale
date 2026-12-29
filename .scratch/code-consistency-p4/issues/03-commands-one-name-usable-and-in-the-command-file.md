# 03: Commands: one name, `usable`, and each in its feature's command file

**What to build:** The palette offers no command that would do nothing, "New wallet" works from every page, and three commands of the add pane go to Transactions first. In the code, the hook of a feature's commands has one name pattern, a command that cannot run says so with `usable`, and every command of a feature is registered in its command file. See "Commands" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **"New wallet" from another page.** On Transactions, "New wallet" from the palette opens Wallets with the empty form in pane 2 and the cursor in Name. On Wallets, by key or palette, it acts as today. It has no early return in `run`.
- [x] **"Move wallet up" and "down".** Each is usable only on Wallets, with an active wallet chosen that is not the first, or not the last, of the active wallets: the same rule that enables the two buttons. Otherwise the palette leaves it out. `run` has no guard.
- [x] **`Alt+↑` and `Alt+↓`** on the first wallet, the last wallet, an archived wallet and with no wallet chosen change nothing: no wallet moves and the chosen row stays. A test presses each in the list.
- [x] **"Clear entered", "Date back", "Date forward".** Run from the palette on Wallets, each opens Transactions and then acts: the date of the add pane is one day earlier or later, or the entered rows are cleared. On Transactions each acts as today and the filters in the address stay.
- [x] **"New category"** has no early return: it is usable once the categories have loaded, and acts as today from every page.
- [x] **No list built by a condition.** The update command and "Open details" are always in their lists, with `usable`. Neither has a key, so the dialog of the keys is unchanged. The list of `pwa` that is empty in the desktop app stays, since "Ask again" has a key that the dialog would otherwise list there.
- [x] **No guard that repeats `usable`.** "Settle debt" and "Forgive the rest" run without testing again what `usable` tested.
- [x] **Hook names.** The hooks that the app shell mounts are `useWalletsCommands`, `useCategoriesCommands`, `useItemsCommands`, `useCurrenciesCommands` and `useProfilesCommands`, beside those that have the pattern already. The Exit key for a screen that stands in place of the shell keeps a name of its own.
- [x] **In the command file.** The three theme commands are registered by a command file of `theme`, the update command by the one of `pwa`, and "New profile", "Rename profile" and "Delete profile" by a hook in the one of `profiles`, which the profile choice calls with its handlers. The app shell registers only navigation, the sidebar and the panes.
- [x] **As today:** every title, key, group and `shortcutPage`; the theme commands change the theme and report a failed save; the update command shows only while an update waits, and not in the desktop app; the three profile commands and their keys work on the profile choice; "Exit profile" works in the shell, on the first start question and on the database gate.
- [x] **Tests.** Each changed hook is mounted in a test router and the usable commands are read from the command store, as the present test of the pwa commands does. The present tests of the commands, the profile choice, the update prompt and the app shell pass, changed only where a hook was renamed.
- [x] Searched again at the end: no call that registers commands in a feature outside a command file; no `run` in a command file that returns early.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched, commands registered outside a command file: the update prompt and the profile choice in the features, and the theme commands in the app shell. The shortcuts dialog and the shell register commands of the app itself and stay. `shared` registers its own (the Undo message, the panes, a button's command) and stays.
- Searched, early returns in `run`: "New wallet" (not on its page), the shared step of the two wallet moves (no wallet, or archived) and "New category" (not loaded). The `if` in "Search transactions" is a branch, not a guard, and stays.
- Searched, lists built by a condition: the update command, "Open details", and the whole list of `pwa` in the desktop app.
- Walked: the two move commands have a key and no `shortcutPage`. Once they are not usable, their key is no longer taken by the command and reaches the list. The list's arrow keys must not act on an arrow with Alt held; if they do today, that is fixed here.
- Walked: the three add pane commands have `shortcutPage: '/'`, so their keys work only on Transactions. Only the palette runs them elsewhere.
- Walked: the profile choice builds its command list anew on each render, on purpose, with a comment. The hook keeps that.
- Tickets 06, 07 and 08 edit the same command files and wait for this one.
- No changelog line: this is a spec's ticket.

## Answer

Built:

- Hooks: `useWalletsCommands`, `useCategoriesCommands`, `useItemsCommands`, `useCurrenciesCommands`, `useProfilesCommands`. New: `useProfileChoiceCommands({ onNew, onRename, onDelete })` in `profiles/commands.ts`, and `useThemeCommands` in the new `theme/commands.ts`. `theme` no longer exports `saveTheme`.
- The update command is in `usePwaCommands`, after "Ask again". "Open details" is always listed.
- `walletMoves` in `wallets/logic/wallet-moves.ts` gives `canMoveUp` and `canMoveDown` to the page's buttons and the two move commands.
- "New wallet" on Wallets moves to pane 2, and elsewhere navigates.

Deviations:

- `wallets-page.tsx` starts in pane 2 while the chosen wallet is `new` (`<Panes entry={...}>`), or the page takes the cursor back to the list as it opens from another page. One effect beyond the ticket: coming back to Wallets by any way while the empty form is still chosen puts the cursor in Name, not on the list.
- Tests that asserted the removed guards in `run` now assert that the command is not offered. Test mocks of the router gained `useNavigate`.

Seen in tests only (happy-dom), not in a browser. `New category` from another page was not changed or checked: its page has `entry={1}`, so the cursor probably ends in the list there.


After the code review: `Alt+↑` on the first wallet and `Alt+↓` on the last reached the browser once the commands were not usable. The list prevents them now. The palette with nothing typed lists the theme commands earlier after a page change, since they register once; left as it is.
