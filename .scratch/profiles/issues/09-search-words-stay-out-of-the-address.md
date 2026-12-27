# 09: Search words of a protected profile stay out of the address

**What to build:** in a **Profile** with a password, what is searched for no longer shows in the page address, so the browser's history does not keep it readable. In a profile without a password, searching stays as it is.

Found while closing out the spec (ticket 08): the filters of the transactions list are in the address, such as `/?text=["wallet"]`. The browser's history keeps them after **Exit**, and so does a bookmark. The user asked for this ticket on 2026-12-27.

**Blocked by:** None

**Status:** needs-triage

To settle before it is built:

- Refresh, Back and Forward use the address today to bring a search back. Suggested: they keep working in a protected profile, from what the tab keeps for each step of its history. Check first whether the browser writes that to disk.
- An address with search words that is opened in a protected profile, such as an old bookmark. Suggested: the search is applied, and the words are taken out of the address.
- Words already in the history from before stay there. Suggested: leave them, as the app cannot remove them.

- [ ] In a profile with a password, searching by text, category, tag, person, amount or any other filter leaves the address without the words
- [ ] In a profile without a password, the address holds the search as today
- [ ] Refresh, Back and Forward in a protected profile do what was settled above
- [ ] After **Exit**, neither the address nor the tab holds a search of the protected profile
- [ ] An end-to-end test in Chrome and WebKit: search in a protected profile, and look at every address the tab went through
