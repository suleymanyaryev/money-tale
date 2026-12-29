# Coding standards

What a reviewer checks and no tool can. A second way to do the same job, found in review, is fixed together with its rule, as a lint rule when it is mechanical.

## Code rules

- No abstraction, helper or generic layer used in only one place. This is against overengineering, not against organizing code: split a long component or hook into well-named components and hooks when it reads better or keeps state close to where it is used, even when each is used once.
- Inline abstractions that only fit today's cases and will likely leak later.
- Keep one simple flow together; no jumping across files or functions.
- Plain over clever; match the surrounding code.
- No handling for rare edge cases the project ignores elsewhere.
- No features, options or configurability the spec doesn't ask for.
- React Compiler memoizes components. Use `useMemo` or `useCallback` only when an effect needs a stable value, or to keep an object that holds state from one render to the next (a cache); the compiler keeps neither. Never for speed alone.
- Style with Tailwind utility classes. Write CSS by hand only when Tailwind has no way to do it.

## One way for each

- A live read is `undefined` until it has answered, and is never drawn as an empty list, or "None" shows before the rows do. `?? []` is for a computation whose result does not show, such as a command's `usable`. The exception is rows that only come a moment later, with no words for "none" and no wrong value.
- A part that can hold typed text or the focus stays mounted while its live query changes, such as when a new row gets its id. The new query has no answer for a moment, and a part that goes away then takes what was typed with it.
- A command that cannot run says so with `usable`, and its `run` never returns early, so that the palette and the key agree with what happens.
- A delete that is not allowed is a disabled button with its reason beside it, from a pure `whyNotDelete` that the command reads too, so that the three cannot disagree. The database still refuses, for a tab that has not yet heard of the use.
- A change to a store that is written in more than one place is one named function, so that what it means is changed in one place.
- A new text that tells the user something is a sentence with a capital and a full stop, so that reasons and messages read alike. A title or a label takes no full stop.

## Comments

- Comment only non-obvious reasons: why the code is this way. The names and the code say what a function does.
- Keep a needed comment short. Every comment has to be updated with the code, and a stale one misleads.

## Tabs

The app runs in many tabs at once, and a tab has more lives than open and closed. A change to what a tab holds, to the browser's storage, to saving, or to closing something says what happens in each of these:

- a second tab with the same data open, and one with other data
- a tab that was refreshed, reopened or duplicated, which keeps its `sessionStorage`
- a tab that the browser put to sleep or discarded, which misses messages from other tabs
- a page brought back whole by Back, with everything it showed
- a tab that still runs the version before this change, which knows none of its messages or locks
- a save that is still running when its row changes in another tab, or when its form is closed or another one is opened
- what stays when all tabs are closed: the storage, the browser's history with its addresses, and downloaded files

## Keys

- A change to which keys a field takes or leaves is tested with the field inside its `Pane`. A key that the field leaves goes on to the pane, which may move the focus.

## Tests of live reads

- A change to what shows while a live read has not answered is tested with a late answer, on the first read and after the query changes. The fakes of the page tests answer at once by default, which the app never does.

## Words in end-to-end tests

- A change to a text on the screen searches `e2e` for the old words. A wait for a text to go passes at once when the text no longer exists, and the test then fails only now and then.
