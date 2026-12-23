# 05: The advanced search

**What to build:** `prefix \` opens a form in the right pane with a field for every filter. It shows the same filters as the search line, and the list follows while it is filled in.

Spec: `../spec.md` (The advanced search; Keys and commands; user stories 24 to 28).

**Blocked by:** 03 (Filter by dates, amount and period), 04 (Work through the "to finish" list)

**Status:** ready-for-agent

- [x] Every filter of the spec has a field, and the form and the line always show the same filters
- [x] A name field takes several values with suggestions; ↓ shows all; its chips have the keys of the line's chips
- [x] The form says once how filters combine; every change applies at once
- [x] Enter with nothing to take, "Go to the matches" and Esc close it and go to the list; "Clear all" removes every filter
- [x] Enter on a row closes the form and shows the details; moving through the list does not close it
- [x] `prefix \` works from any page and in the Russian layout; the button at the end of the search line opens and closes the form
- [x] The form is readable at phone width
- [x] Story: the advanced search
