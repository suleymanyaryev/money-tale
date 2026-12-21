# 5. People, events, tags and shops

**Goal:** every kind of extra information has its own field, so none of it goes in the note.

## Stories

- I can say who a transaction is for or from by picking one or more people.
- I can put a transaction under one **Event**, such as Ramadan 2026.
- I can add tags for what no other field says, such as `home-ag`.
- I can say where I bought something by picking a **Shop**.
- I pick each of these from suggestions, so I do not make spelling variants.
- I can rename and merge entries in each list.

## Rules

[People, events, tags and shops](../planning/feature-scope.md#people-events-tags-and-shops).

The rows get the fields people, tags and event, and a single line's shop goes in the "More" field. The quick line now also reads `@` person, `#` tag, `^` event and `shop:`. Every marker's name is one word with `_` for a space (`^Ramadan_2026`), also for `/` and `$`.

## Not included

- A person's page with their debt (milestone 9)
- Setting the shop, tags, people and event once for a whole receipt (milestone 6)
- Filtering by these fields (milestone 10)
- Event budgets and event pages (later versions)

## Done when

- [x] A line with two people and two tags is saved from one quick line and shows both in its row
- [x] `@wife potato 5` reads the person and the item correctly
- [x] A new person, event, tag or shop is created only through "Create ..."
- [x] Merging two people leaves one link on a transaction that had both
- [x] An entry that a transaction uses cannot be deleted
- [x] An event can have a start date, an end date, both or neither, and the end is never before the start

## Tables released

| Table | Columns |
|---|---|
| `people`, `tags`, `shops` | `name`, `created_at`, `updated_at` |
| `events` | `name`, `start_date`, `end_date`, `created_at`, `updated_at` |
| `transaction_people` | `transaction_id`, `person_id` |
| `transaction_tags` | `transaction_id`, `tag_id` |
| `transactions` (added) | `event_id`, `shop_id` |
