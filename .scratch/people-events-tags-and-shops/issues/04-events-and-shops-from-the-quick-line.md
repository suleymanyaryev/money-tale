# 04: Events and shops from the quick line

**What to build:** I can put a transaction under one event and say which shop it was bought at. `^Ramadan_2026 shop:Ak_gaya dates 40` saves one line under the event Ramadan 2026 at the shop Ak gaya. Suggestions and "Create …" work after `^` and `shop:`; a new event is made with no dates. Two different events, or two different shops, on one line cannot be read ("A line has one event."); the same one twice is kept once with a warning. "Reads as" gains Event and Shop rows. The event shows in the day-card row as `^Ramadan_2026`, in the grid's Event column and in the details pane with its dates; the shop shows as `shop:Ak_gaya` in the More cell and in the details pane, not in the day-card row.

Spec: `../spec.md` (Tables; Database functions; The quick-line reader; The Transactions page). Rules: "People, events, tags and shops" in `docs/planning/feature-scope.md`.

**Blocked by:** 02 (People from the quick line)

**Status:** ready-for-agent

- [ ] The `events` table (`name`, `start_date`, `end_date`, `created_at`, `updated_at`) and the `shops` table (`name`, `created_at`, `updated_at`) exist, local-only; `transactions` gains `event_id` and `shop_id`, indexed; all are in the released list of the schema test
- [ ] Adding an event or a shop follows the name rules; an event is added with no dates
- [ ] Adding a transaction takes an event and a shop and refuses one that does not exist; restore is refused when the event or shop is gone
- [ ] The reader reads `^` and `shop:` with `_` for spaces, one of each per line; two different ones are unreadable, the same one twice is kept once with a warning; neither says it comes in milestone 5
- [ ] Suggestions and "Create …" work after `^` and `shop:`
- [ ] "Reads as" shows Event and Shop; the day-card row shows the event; the grid shows the event in its column and the shop in More; the details pane shows both, the event with its dates in "Stored as"; the written-back quick line includes both
- [ ] Tests on real SQLite cover names and add, delete, restore with an event and a shop; pure tests cover the reader rules, suggestions and write-back
