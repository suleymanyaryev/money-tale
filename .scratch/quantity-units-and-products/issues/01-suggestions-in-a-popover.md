# 01: Suggestions in a popover

**What to build:** A prefactor, with no new list and no new data. Today the suggestions of the quick line sit in the page's flow, so the quick line, "Reads as" and the grid jump up and down while a name is typed. They move into a popover anchored above the quick line, for every list: items, categories, wallets, people, tags, events and shops. The cells of the grid and the header fields of the **Slip** use the same popover component, so suggestions look and behave the same everywhere on the Transactions page.

The keys do not change: Up and Down choose, Tab or Enter takes, Esc closes the popover and keeps the text. Which row is highlighted first does not change. The popover never takes the focus from the text.

Spec: `../spec.md` (The suggestion popover; user stories 75a, 75b, 75e, 75f). Look: the suggestions of variant B of the prototype, see Further Notes; the groups of that variant come with ticket 07.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Typing a name in the quick line opens the suggestions in a popover above it, for each of the seven lists, with "Create …" last where the list has one
- [ ] Opening and closing the popover changes the place and size of no other element: the quick line, "Reads as" and the grid stay where they are
- [ ] The popover is as wide as the quick line, grows upwards, and scrolls inside when it has more rows than fit
- [ ] Up, Down, Tab, Enter and Esc act as they do today, and the existing Transactions page tests for suggestions pass unchanged in what they assert
- [ ] A cell of the grid and a header field of the slip show their suggestions with the same component and the same look
- [ ] The focus stays in the text while the popover is open
- [ ] The popover has a story with one plain list, a list with "Create …", and more rows than fit, and passes the accessibility check in both themes
- [ ] A page test proves that the quick line does not move when the popover opens
