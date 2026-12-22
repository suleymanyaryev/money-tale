# 01: Suggestions in a popover

**What to build:** A prefactor, with no new list and no new data. Today the suggestions of the quick line sit in the page's flow, so the quick line, "Reads as" and the grid jump up and down while a name is typed. They move into a popover anchored above the quick line, for every list: items, categories, wallets, people, tags, events and shops. The cells of the grid and the header fields of the **Slip** use the same popover component, so suggestions look and behave the same everywhere on the Transactions page.

The keys do not change: Up and Down choose, Tab or Enter takes, Esc closes the popover and keeps the text. Which row is highlighted first does not change. The popover never takes the focus from the text.

Spec: `../spec.md` (The suggestion popover; user stories 75a, 75b, 75e, 75f). Look: the suggestions of variant B of the prototype, see Further Notes; the groups of that variant come with ticket 07.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Typing a name in the quick line opens the suggestions in a popover above it, for each of the seven lists, with "Create …" last where the list has one
- [x] Opening and closing the popover changes the place and size of no other element: the quick line, "Reads as" and the grid stay where they are
- [x] The popover is as wide as the quick line, grows upwards, and scrolls inside when it has more rows than fit
- [x] Up, Down, Tab, Enter and Esc act as they do today, and the existing Transactions page tests for suggestions pass unchanged in what they assert
- [x] A cell of the grid and a header field of the slip show their suggestions with the same component and the same look
- [x] The focus stays in the text while the popover is open
- [x] The popover has a story with one plain list, a list with "Create …", and more rows than fit, and passes the accessibility check in both themes
- [x] A page test proves that the quick line does not move when the popover opens

## Comments

- Esc: until now it cleared the quick line, or cancelled the edit of a cell, also while suggestions were open. The ticket and story 75e say it closes the popover and keeps the text, so the first Esc now does that and the next one does what Esc did before. Four page tests that pressed Esc with suggestions open press it twice now; what they assert is unchanged. None of them is in the tests for suggestions.
- "Reads as" also grew when a name was started, because it says at once that the name cannot be read, and that pushed the quick line up. Its warnings and reasons now show just above the panel, outside the flow. On a phone, where the panel is under the quick line, they stay inside it.
- A cell's popover stays under the cell, as before. It is now kept inside the screen on the right, and scrolls when there is little room below.
- The highlighted row uses a light orange and not the prototype's tint, because the tint equals the surface colour in dark.
- The page tests in happy-dom have no layout. The proof that nothing moves is in real Chrome: a story of the quick line for all seven lists, and a step on the whole page in the e2e test of entering single lines.
