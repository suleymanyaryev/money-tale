# 03: One name order and one `Named` type in `shared/names`

**What to build:** The order of names is declared once, and a thing with an id and a name has one type. Every list sorts as today. See "Small helpers" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **The comparison.** One function in `shared/names` compares two names with the Turkmen collator that ignores case, and holds the one comment that says why. Its unit test shows a Turkmen letter in its place ("Çaý" after "Cat" and before "Dog") and that "apple" and "Apple" compare as equal.
- [x] **The four users call it.** People with debts, the entries of a named list, the item tree and the category tree declare no collator. Each keeps its own extra order: built-in entries stay first on the lists pages. No file outside `src/shared` has `new Intl.Collator`.
- [x] **Lists sort as today.** The present tests of those four that assert an order with Turkmen letters pass without a change to what they expect.
- [x] **`Named`.** One interface in `shared/names` has `id` and `name`. No file in `src` writes `{ id: string; name: string }` inline, in features or in `src/db`, also not as the bound of a generic. The two present types called `Named` are gone, and the one that was a list is written `Named[]`.
- [x] **Nothing else about the types moves.** The `Lists` and `Names` types of the readers keep their names and their fields; only the type of each field is shorter. A type with more fields than `id` and `name`, such as a wallet with its currency, is untouched.
- [x] `pnpm typecheck` passes, and the tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- This is a change of types and of four sort calls. No test of behaviour should need a new expectation.
- The lint rule that keeps the collator in one place is ticket 04.
- No changelog line: nothing here can be noticed.

## Answer

- **`compareNames`** in `src/shared/names/compare-names.ts` and **`Named`** in `src/shared/names/named.ts`.
- `Unit` in `shared/quantity` has the same two fields and stays: it is a named type of its own.
- Queries in `src/db` that sort by name use `COLLATE NOCASE`, which does not know the Turkmen alphabet. That is older than this piece and was not changed.
