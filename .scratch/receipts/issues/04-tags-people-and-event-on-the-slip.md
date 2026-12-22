# 04: Tags, people and event on the slip

**What to build:** I set the tags, people and event once on the slip, and every line takes them. One line can still differ: `#work` and `@son` add, `^wedding` replaces the event, and `#-home-ag` or `@-wife` drops what the header has. Each row shows its own full values.

Spec: `../spec.md` (Tables; The quick-line reader; The add pane). Rules: "On a receipt line" in `docs/planning/feature-scope.md`. ADR 0003 (link rows).

**Blocked by:** 03 (Start, type and close a receipt)

**Status:** ready-for-agent

- [ ] `receipt_people` and `receipt_tags` exist with their own ids and indexes on both columns, and are in the released list of the schema test
- [ ] The slip has Tags, People and Event, written with their markers, with suggestions and "Create …"
- [ ] Each line stores its own people, tags and event; the header's are stored on the receipt and survive a restart
- [ ] `#` and `@` add to the header's, a value the header already has is kept once, and `^` replaces the header's event
- [ ] `#-name` and `@-name` drop the header's tag or person on that line; suggestions after them are only what the header has, with no "Create …"
- [ ] A drop of something the header does not have, or with no receipt open, is unreadable with its reason
- [ ] "Reads as" says "receipt" for values from the header and "typed" for the line's own
- [ ] A line's wallet, tags, people and event can be changed in its cells without changing any other line
- [ ] "As a quick line" of a receipt line is the single line that would store the same fields, and reads back to them
- [ ] Tests on real SQLite cover the links; pure tests, written first, cover adding, replacing, dropping and each unreadable drop; a page test saves a line with `#-home-ag`
