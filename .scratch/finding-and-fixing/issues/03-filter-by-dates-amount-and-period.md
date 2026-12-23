# 03: Filter by dates, amount and period

**What to build:** The user limits a search with `from:`, `to:`, `>50`, `<100`, `50..100` and `period:`.

Spec: `../spec.md` (Filters: dates, amounts, period; The search line; user stories 8 to 10, 14).

**Blocked by:** 01 (Find by the search line)

**Status:** ready-for-agent

- [x] `from:` and `to:` take a day or a month, both inclusive; a month in `to:` means its last day
- [x] Amounts are inclusive, compared without the sign, in the currency of each transaction's own wallet and with its decimals
- [x] `period:` takes a month or a range and matches a period that shares a month with it; a transaction with no period never matches
- [x] A new date limit, amount limit or period takes the place of the old one
- [x] An impossible date, month or range is unreadable, with its reason
- [x] All of them combine with the filters of ticket 01 and are kept in the URL
