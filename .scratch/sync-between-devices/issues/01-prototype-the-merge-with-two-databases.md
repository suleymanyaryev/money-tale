# 01: Prototype the merge with two databases

Type: prototype
Status: open
Blocked by: none

A throwaway prototype, with no relay and no network, that shows whether the merge in `../spec.md` keeps devices equal and the data valid. The conflict rules are proposed defaults, and the prototype may change them.

## Question

Does last write wins per row, with a version per row from a hybrid clock and our own triggers, keep two and three databases equal, and do the triggers hold on PowerSync's real tables?

## For agents

What the prototype has to show:

- Random edits, deletions and undos on two databases, exchanged in random order and with repeats, end with equal data
- The same holds for three databases that exchange only through a numbered list of changes, as a relay would hand them out
- Every conflict case in GitHub issue #38 ends as described
- The triggers record every insert, update and delete on PowerSync's real tables in a browser, and still do after a reload and after a column is added
- Applied remote changes and migrations are not recorded as local edits
- Making a snapshot of 20,000 transactions and applying it is timed
- The findings go into the answer here; `../spec.md` is not edited

Build and run it in a subagent (`prototype` skill); the decisions stay in the main session.
