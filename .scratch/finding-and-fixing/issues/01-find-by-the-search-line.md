# 01: Find by the search line

**What to build:** `prefix /` puts the user in a search line over the list of the Transactions page. They type text and names with the quick line's markers, and the matches of all dates take the place of the month. Filters are chips that can be added to, replaced and removed by keyboard, and a reload keeps them.

Spec: `../spec.md` (Filters; The search line; The list while a search is on; Database functions: Find; Keys and commands; user stories 1 to 7, 12, 13, 15 to 23, 29, 36 to 38, 44, 65 to 67).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Filters for text, category, item, person, tag, event, shop and wallet work alone and together: values of one field match any, different fields match all, a parent includes its children
- [ ] Text finds notes, item names and product names, ignoring letter case in Turkmen and Russian
- [ ] Suggestions offer built-in and archived categories and archived wallets
- [ ] The reader is a pure function, built test-first; a word it cannot read stays in the line with its reason, and Enter does not leave the line
- [ ] Enter adds, Shift+Enter keeps only what was typed since the keyboard came to the line, and typed text becomes a chip; every key in the two key lists of the spec works, on the line and on a chip
- [ ] The search covers all wallets and dates; the wallet picker, balance, month tabs and month flow are hidden, and clearing the search brings back the month and wallet shown before
- [ ] Only the first matches are drawn, and more come on scrolling and when the keys reach the last one
- [ ] Filters are in the URL: reload and Back keep them, the page's own commands keep them, and an unreadable value or an id that no longer exists is dropped
- [ ] Enter on a match opens its details, and editing works as before
- [ ] `prefix /` works from any page and in the Russian layout; the existing shortcut tests pass unchanged
- [ ] The search line is readable at phone width
- [ ] Stories: the search line empty, with chips, with suggestions, with an unreadable word, with a focused chip
