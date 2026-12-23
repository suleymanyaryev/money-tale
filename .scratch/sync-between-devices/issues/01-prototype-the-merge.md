# 01: Prototype the merge with two databases

**What to build:** A throwaway prototype, with no WebRTC, that shows whether the merge in `../spec.md` keeps devices equal and the data valid.

**Blocked by:** None. The conflict rules are proposed defaults; the prototype may change them.

**Status:** needs-triage

- [ ] Random edits, deletions and undos on two databases, exchanged in random order and with repeats, end with equal data
- [ ] The same holds for three databases that sync only in pairs
- [ ] Every conflict case in the GitHub issue ends as described
- [ ] The triggers record every insert, update and delete on PowerSync's real tables in a browser, and still do after a reload and after a column is added
- [ ] Applied remote changes and migrations are not recorded as local edits
- [ ] The first exchange of 20,000 transactions is timed
- [ ] The findings are written into the spec
