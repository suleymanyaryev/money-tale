# 01: Keep editing quick at the end of a very long list

**What to build:** Every row the user has scrolled to stays drawn. After scrolling to the end of 4,014 matches, one changed note took 3.3 s to show (measured once). With about 1,600 rows drawn it takes about 0.1 s. An edit shows quickly wherever the user is in the list.

Found while building milestone 10 (`.scratch/finding-and-fixing/issues/09-quick-with-20000-transactions.md`, Comments). The query is not the cause: SQLite reads 4,000 such rows in 15 ms. Drawing only the rows in sight should solve it. Low priority: it takes thousands of rows scrolled through.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The case is measured again first, with repeats, and added to `pnpm speed`
- [ ] With 20,000 transactions, an edit at the end of 4,000 matches shows within 200 ms
- [ ] The keys of the list, Shift with an arrow, "select all" and going on from a row that left work as before, also for rows that are not drawn
- [ ] The place in the list is kept after an edit, and when the details close
- [ ] A plain month opens and moves no slower than before
