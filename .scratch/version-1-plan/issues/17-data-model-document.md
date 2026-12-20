# Write the data model document

Type: task
Status: open
Blocked by: 02, 15, 16

## Question

Write `docs/planning/data-model.md`: every version 1 table with its columns, types and relations, the reason for each non-obvious choice, and the room left for later versions. The user reviews it.

From "Room for later versions": its answer holds the rules every version 1 table follows (a table per kind, link tables, created and changed times, text codes, fixed ids for built-in categories, `settings` for the device and `data_settings` for the data) and the table of what each later feature adds. Use both as they stand.

From "Write the feature scope document": the field table under "The parts of a transaction" in `docs/planning/feature-scope.md` is the list of what a transaction holds; the data model links back to that document instead of repeating rules.
