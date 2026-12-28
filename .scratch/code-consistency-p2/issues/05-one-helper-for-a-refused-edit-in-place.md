# 05: One helper for a refused edit in place

**What to build:** The four edits in place that return the reason of a refusal share one catch. Nothing changes on screen. See "The three ways" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **The helper** is in `shared`, beside the errors. It runs a write and returns nothing when it goes through. When the write throws an `IntegrityError` it returns its text. For anything else it logs the error and returns the fallback text its caller gave. It has no option flags, and a unit test for the three cases.
- [x] **Its four users** are: keeping a cell of the grid or the receipt, entering a line, making a name while typing (also a product), and saving a product cell on the items page. Each keeps the shape it returns to its callers today and its own fallback words: "could not save the change", "could not save the line", "could not create the …" with its noun, and "The product could not be saved. Try again."
- [x] **Read as today.** A refused cell still shows "Not kept: …" with the reason from `src/db`; a refused line still shows its reason in the quick line; a refused "Create …" still shows its reason; a refused product cell still shows its reason under the cell. The present tests that assert these pass without a change to what they expect.
- [x] The transactions feature and the items feature hold no `instanceof IntegrityError`.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- No changelog line: nothing here can be noticed.

## Answer

The helper is `refusalOf(write, fallback)` in `src/shared/errors/refusal-of.ts`. It logs a failure under its fallback text, so only the words in the console changed. The last `instanceof` of the items feature was in the item form and went with ticket 03.
