# 01: Prototype the look of the armed state

**What to build:** A throwaway prototype of the Transactions page that I can press keys in, to choose how three things look: the number badge in the corner of each **Pane** while the app is armed, the mark of the active pane (shown at all times), and the strip at the bottom that lists the action keys. It offers a few variants of each, in both themes, with the list, the add pane and the quick line as panes 1, 2 and 3. It also shows a dimmed badge for a pane that cannot be used. The prototype is also the place to try whether Firefox and Safari let the page take `Ctrl+B`. It ends when I pick a variant, and the choice is written into the spec.

Spec: `../spec.md` (Hints and texts; Further Notes).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The prototype arms on `Ctrl+B` and shows the badges, the page letters and the strip until the next key
- [x] At least two variants each of the badge, the active-pane mark and the strip, switchable without a reload, in the light and the dark theme
- [x] A dimmed badge is shown for a pane that cannot be used
- [x] The badge is highlighted but quiet: it does not cover the content of the pane or move it
- [x] `Ctrl+B` is tried in Chrome, Firefox and Safari, and what each does is written in the spec's Further Notes
- [x] The user has chosen the variants, and the spec's "Hints and texts" says what the look is, with the decision-rich part of the prototype inlined if prose cannot say it
- [x] The prototype is not part of the app and is not imported by it

## Comments

The user chose Badge A (a corner tab hanging from the pane's top-right), Mark A (a 3px orange line along the top of the active pane) and Strip C (a box in the empty part of the navigation under the page links), with the dimmed badge as prototyped. The look is written into the spec's "Hints and texts", and the `Ctrl+B` findings into its Further Notes. The prototype stays off the app, on branch `prototype/armed-state` (commit 0b8b8de), file `src/features/transactions/pages/armed-state.prototype.stories.tsx`, run with `pnpm prototype:armed-state` there.
