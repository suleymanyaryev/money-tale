# 08: Change the other fields of many

**What to build:** The change form offers the remaining fields: wallet, item, date, event, shop, period, note, the "to finish" mark, and adding or removing one tag or person.

Spec: `../spec.md` (The change form; Database functions: What refuses; user stories 45, 56 to 58, 61).

**Blocked by:** 07 (Change the category of many)

**Status:** ready-for-agent

- [x] Each field can be changed for many, with suggestions for names and one undo
- [x] Item, event, shop, period and note can be emptied; a new note takes the place of the old ones
- [x] Adding or removing a tag or a person leaves the others on each line
- [x] Every row of the spec's refusal table refuses with a reason a user understands, such as an item on a transfer, a date on a receipt line, or a wallet of another currency
- [x] The mark cannot be cleared on a line with no category
- [x] A transfer takes a date, a tag and a note once, on both halves, also when both halves were given; the fee follows the date
- [x] A date with no rate for the wallet's currency refuses
- [x] Database tests cover each field and each cell of the refusal table
