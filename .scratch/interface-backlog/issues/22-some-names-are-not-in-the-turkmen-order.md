# 22: Some names are not in the Turkmen order

**Type:** task

**Category:** bug

**Status:** resolved

**GitHub:** #129

**Blocked by:** None

Found by the review of `.scratch/code-consistency-p1/spec.md` on 2026-12-28. Older than that piece.

**What happens:** An item has the products "Zebra", "Çaý" and "Cat". Its table on the Items page lists them as Cat, Zebra, Çaý. The lists of people, tags, events, shops, units, items and categories put the same names as Cat, Çaý, Zebra.

**What the code does today**

- Four queries in `src/db` sort with `COLLATE NOCASE`: the products, the units, and the people and tags of a transaction and of a receipt's header. SQLite then ignores case only for A to Z, and puts every name that starts with another letter after Z. Checked in SQLite with these names.
- The other lists are sorted in the app with `compareNames` (`src/shared/names/compare-names.ts`).
- Shown in the order of the query: the products of an item, and the people and tags in the details of a transaction. By reading only.
- The Units tab sorts again with `compareNames`, so it is right.

**Open**

- Where to sort. The products can be sorted in the app with `compareNames`, as the other lists are. The people and tags come as JSON text that is already in order, "the only order every screen can agree on" (`linkedColumn` in `transaction-queries.ts`), and the CSV export reads names through the same function. Sorting them in the app needs the names at each place that shows them.
- Whether the people and tags are worth it. A transaction seldom has more than two of them, so the products alone may be enough.

## Answer

Settled with the user on 2027-01-02: the people and tags are in, and the CSV file follows the screen.

- The products of an item are sorted by `productsOf` in `src/features/items/logic/products.ts`.
- The people and tags are sorted in `markedText` (`src/features/transactions/logic/marker-text.ts`), which every screen writes them with.
- The CSV file sorts its names in `src/features/transactions/logic/matches-csv.ts`.
- The four queries keep `COLLATE NOCASE` as a steady base order. Suggestions keep their own ranking.

