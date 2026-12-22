# 05: Change the header after typing lines

**What to build:** I find out that the receipt was on the wrong wallet or day, and fix it once on the slip. Lines that had the old value follow; a line with its own wallet or event stays as it is. If one line cannot take the change, nothing changes and the field says why.

Spec: `../spec.md` (Database functions: Receipts, Change the header; Keys and commands).

**Blocked by:** 04 (Tags, people and event on the slip)

**Status:** ready-for-agent

- [ ] The slip's fields can be changed at any time, and the lock from ticket 03 is gone
- [ ] A new date or shop changes every line; a new wallet or event changes only the lines that had the old one
- [ ] A tag or person removed from the header leaves every line that has it, and one added reaches every line that lacks it; a tag typed on one line only stays; links that stay keep their rows
- [ ] Shop, tags, people and event can be cleared
- [ ] Lines whose date or wallet changed take the rate valid then
- [ ] The receipt and its lines change in one write transaction; when one line has no rate, nothing changes and the value stays in its field with the reason
- [ ] `Alt+[` and `Alt+]` step the open receipt's date by the same rules, and the day list follows
- [ ] Tests on real SQLite cover every field with a line that has its own wallet, its own event, an added tag and a dropped tag, the rates, and a refused change; a page test shows a refused change on the slip
