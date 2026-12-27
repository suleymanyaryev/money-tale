# 10: Try profiles in real Safari

**What to do:** run the 12 steps at the end of ticket 08 (`08-the-whole-flow-offline-and-close-out.md`, "To try in real Safari on the Mac") once by hand. The user put this off on 2026-12-27, and profiles were built and tested without it: the tests run in Chrome and Playwright's WebKit only.

Steps 11 and 12 matter most. They check that Back never shows the data of a profile that another tab closed, which no automated browser could show.

**Blocked by:** None

**Status:** ready-for-human

- [ ] Steps 1 to 10 show what the list says
- [ ] Step 11: Back after an exit in another tab shows the list and no data, not even for a moment
- [ ] Step 12: a profile whose tab went to another website is deleted at once, and Back shows no data
- [ ] A step that fails has a ticket of its own
