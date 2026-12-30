# 01: Make the filter line usable by another page

**What to build:** A prefactor with nothing new on screen. Today the search line, its chips and the reading of filters from the address belong to the Transactions page alone: the filters are read from that page's address, and applying them always goes to that page. After this ticket a second page can show the same filter line over its own address, and can send the user to one transaction on the Transactions page. The Transactions page behaves exactly as today.

Spec: `../spec.md` (Implementation Decisions, "Filters"; user stories 43, 47, 48).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The reading of the filter line (markers, suggestions, unreadable words), its chips and the filter list are offered through the public entry of the Transactions feature, in a form where the page that shows them says which address holds its filters
- [x] A page can leave out fields: with `from` and `to` left out, they are not offered, not read from typed text as filters, and ignored when found in the address
- [x] The public entry offers one function that opens the Transactions page on one given transaction: its month is shown, the transaction is chosen and its details are open. With a search on, the search is ended first
- [x] On the Transactions page nothing changes: `prefix /`, `prefix \`, `prefix q`, the chips, the total and the address work as today. Its existing tests pass unchanged, except where they name what moved
- [x] Today's state, walked: the filters are read with the address of `/` fixed in one hook, applying them navigates to `/` in one function, and the chosen transaction and the shown month live in the list's store. Each of the three is changed here or named in the answer as staying
- [x] No rule of `docs/architecture.md` is bent: the other page will import only the public entry

## Answer

The Transactions feature offers its filter line to other pages. All of it is in `src/features/transactions/index.ts`:

- `useFilterLine({ params, apply, lists, areListsRead, leftOut })` reads the filters from the `params` of the page and gives edited ones to `apply`, which puts them in the page's own address. It returns `line`, the props of `FilterLine`, and `applied`, the filters with the text still being typed. What is typed is kept in the component, not in the store of the Transactions page, so the two pages never see each other's.
- `FilterLine` is the field, its suggestions, its reasons and its chips. It takes `line` and `toList`, which gives the keyboard to the list of the page. The button of the advanced search and the `prefix /` label stay on the Transactions page, in `SearchLine`, which now wraps it.
- `readSearch(params, leftOut)` checks an address, `filterParams` is for a page that changes the filters itself, such as with a history entry of its own.
- `goToTransaction(navigate, { id, date, walletId })` opens the Transactions page on one transaction, with a new history entry.

A field in `leftOut` is dropped from the address, and its typed marker is refused with "“from:” is not a filter.", as any unknown marker is. Only the limits (`from`, `to`, `min`, `max`, `period`) can be left out, as nothing else is asked for.

Today's state:

- **The address of `/` in one hook** stays in `use-filters.ts`: it is the Transactions page saying where its own filters live. Commands and the advanced search reach that line from outside, so its draft and unsettled filters stay in the store. Another page uses `useFilterLine`.
- **Applying navigates to `/` in one function** stays in `apply-filters.ts`, for the Transactions page and `prefix q`. Another page gives its own `apply`.
- **The chosen transaction and the shown month in the list's store** stay there, and are not in the address. `goToTransaction` sets them, so no other page needs the store.

Deviations:

- When the Transactions list shows another wallet than that of the transaction, `goToTransaction` sets it to all wallets. The list would otherwise leave the transaction out and let go of it. That choice is remembered, so it stays after coming back. The wallet of new transactions does not change.
- The keyboard lands on the row of the transaction in the list, with the details beside it, as whenever the page opens with a transaction chosen.
- `changeSetting` in the test setup `search-page-setup.tsx` did nothing. It now changes the stored setting, as the real one does. No existing test was changed.

The test "steps the date with the arrows … while the calendar is open" in `transactions-page.test.tsx` failed before this ticket too, at `14f0ff19`, on 30 December 2026.
