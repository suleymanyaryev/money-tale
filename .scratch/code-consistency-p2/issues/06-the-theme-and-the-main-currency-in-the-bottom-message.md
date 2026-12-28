# 06: The theme and the main currency report in the bottom message

**What to build:** A failed theme save and a failed main currency save in Settings are reported where every other failed action is: in the message at the bottom. See "What moves to `attempt`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **Theme, from the palette.** Run "Use dark theme" while the settings write fails. The page goes dark and back to the saved theme, and the message at the bottom says "Could not save the theme." It goes after 6 seconds like any message.
- [x] **Theme, in Settings.** Choose Dark while the write fails. The chosen option returns to the saved one, and the same message shows.
- [x] **A newer choice is not undone.** Choose Dark, then Light before the first save has failed. When the first fails, the page stays light.
- [x] **The top box is gone.** The theme error store, its component, its mount in the app shell, its export from the theme feature and its test are deleted. No text "The theme could not be saved, so it was changed back." is left in `src` or `e2e`.
- [x] **Main currency in Settings.** Choose EUR while the write fails. The options return to the saved currency, and the message says "Could not save the main currency." When `src/db` refuses the change with a reason, the message is that reason. No red line shows under the options.
- [x] **First start, as today.** With a failing write, Continue shows "Your choice could not be saved. Try again." above the button, and the button is disabled while saving. Its catch tests no error class.
- [x] The theme feature and the currencies feature hold no `instanceof IntegrityError` outside the rate form, which is ticket 04. The hook the two currency screens share is deleted if one user is left.
- [x] The present theme tests are rewritten to assert the message in the undo store. The tests pass in both `pnpm test` and `pnpm test:fast`.

## Answer

The theme and the main currency in Settings save through `attempt`. The theme error store, its component and its test, and the hook of the two currency screens are deleted.

When an older theme save fails after a newer choice, the page keeps the newer one, and "Could not save the theme." shows. Before, nothing showed.
