# 06: CSV of the matches

**What to build:** while a search is on, a "CSV" button beside the total of the matches, and a command in the palette, download every match as `money-tale-transactions-<today>.csv`: one row per transaction, with names instead of ids.

Spec: `../spec.md` (CSV; Commands; user stories 33 to 41).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Every match of the current filters is in the file, not only the drawn ones
- [ ] The columns, in order: date, wallet, amount, currency, category, parent category, item, product, quantity, unit, size, size unit, people, tags, event, shop, note, to finish, period start, period end, original amount, original currency, rate, receipt id, transfer id
- [ ] Amounts are signed decimals with a dot and no thousands separator; quantities and sizes are decimals; "to finish" is `yes` or empty; empty values are empty cells
- [ ] People and tags are joined with `, ` in one cell each
- [ ] A transfer is two rows and its fee a third, sharing the transfer id. The lines of a receipt share the receipt id
- [ ] The file is comma-separated UTF-8 with a byte order mark and a header row. A cell with a comma, a quote or a line break is quoted
- [ ] The text is built by a pure function, tested with Turkmen and Russian names and a note with a comma, a quote and a line break
- [ ] The rows come from one query in the database layer, tested on real SQLite: a name for every id, the parent category, the people and tags of a row, both halves of a transfer and its fee
- [ ] The button and the command are there only while a search is on
