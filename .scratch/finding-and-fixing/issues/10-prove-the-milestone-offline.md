# 10: Prove the milestone offline

**What to build:** One end-to-end test runs the milestone offline and by keyboard only, and the documents say what was built.

Spec: `../spec.md` (Testing Decisions: the end-to-end test; Further Notes: When this ships).

**Blocked by:** 05 (The advanced search), 08 (Change the other fields of many), 09 (Quick with 20,000 transactions)

**Status:** ready-for-agent

- [ ] The end-to-end test, offline and without the mouse: find by the line, add a filter in the form, reload, select all, change the category, undo, finish one "to finish" line, delete several and undo
- [ ] Every done-when line of the milestone file is proven by a named test, and its box is ticked
- [ ] The common list in the milestones README is checked, at phone width in an emulated phone and in light and dark
- [ ] The feature scope says what the text search covers, how filters combine, which fields can be changed for many, and that a refusal changes nothing
- [ ] `GLOSSARY.md` has **Filter** and **Selection**; `docs/architecture.md` is up to date where the Transactions feature and the database layer grew
- [ ] `pnpm check` and the end-to-end tests pass
