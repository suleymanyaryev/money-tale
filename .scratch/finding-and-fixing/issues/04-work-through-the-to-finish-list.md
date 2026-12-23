# 04: Work through the "to finish" list

**What to build:** `prefix q` lists everything marked "to finish", from any page. The user finishes a line in its details, it leaves the list, and Down goes on to the next one.

Spec: `../spec.md` (To finish; The list while a search is on: a line that stops matching; user stories 11, 40 to 43, 46).

**Blocked by:** 01 (Find by the search line)

**Status:** ready-for-agent

- [x] `prefix q` replaces all filters with the "to finish" filter and puts the keyboard on the first match; it is in the palette
- [x] A lone `?` in the search line adds the same filter
- [x] A line whose mark is cleared leaves the list at once, and its details stay open
- [x] Down then goes to the row that came after it, Up to the one before it; this holds for any edit that makes a row stop matching
- [x] Giving a category does not clear the mark
