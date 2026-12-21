# 01: Marker names are one word, with `_` for a space

**What to build:** Before the new markers arrive, the existing ones follow the new rule. A name after `/` or `$` is one word, and `_` in it stands for a space, so `/fruits_&_veggies kiwi 14` reads the category Fruits & veggies, the item Kiwi and the amount 14, and `$home_balance 20` puts the line in Home balance. The words after a marker's word are read as they would be on their own; the "longest known name wins" rule goes. The item, with no marker, still runs over spaces. Taking a suggestion for a category or wallet writes its name with `_`, and the details pane's "As a quick line" writes `/` and `$` names with `_`. This is the prefactor the four new markers build on.

Spec: `../spec.md` (The quick-line reader; Suggestions). Rules: "Quick line", Names, in `docs/planning/feature-scope.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `/` and `$` read one word; `_` in it is a space; names are found ignoring letter case
- [ ] The words after the marker's word are read on their own: `/fruits_&_veggies kiwi 14` is category, item, amount; `/fruits & veggies kiwi 14` now reads `/fruits` and the item `& veggies kiwi`
- [ ] `/taxi 20` and `$cash 20` read as before
- [ ] The item keeps today's rule and runs over spaces until the next marker or number
- [ ] Taking a category or wallet suggestion writes its name with `_` for the spaces
- [ ] Writing a transaction back as a quick line uses `_` in `/` and `$` names, and the reader reads it back to the same fields
- [ ] The milestone 4 reader tests for "the longest known name" are rewritten with `_`, not deleted; the suggestion and write-back tests cover `_`
