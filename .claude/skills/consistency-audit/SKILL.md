---
name: consistency-audit
description: Find where the code does the same job in more than one way, and write the list of divergences for the user to settle.
disable-model-invocation: true
---

A **divergence** is one job done in more than one way. The audit describes divergences and changes no source file; the user settles them afterwards. A subagent cannot see a divergence with files it did not read, so each one describes its own group and you compare.

1. **Scope.** Without a scope from the user, ask: the source, or the tests, stories and `e2e`. Leave out what the last audit under `.scratch/` already settled.

2. **Group.** Split the files in scope into groups of 50 to 80, keeping code that does the same kind of job together and splitting a large feature by its folders. Every file belongs to exactly one group.

3. **Survey.** Copy [BRIEF.md](BRIEF.md) to the scratchpad. Its topics are written for the source: for another scope, replace them with what those files do again and again. Start one subagent per group in one message, each given the brief's path, its folders, its main topics and the path for its report.

4. **Compare.** A divergence is a topic where two groups describe different ways, or one group lists variants. Count each again with grep, and leave out a count you cannot confirm. Read the code of anything that looks like a defect, and say that it was not reproduced.

5. **Write** `.scratch/<effort>/audit.md`, with the group reports in `groups/` beside it:
   - how it was made, and what was not read
   - possible defects
   - what is already consistent
   - the divergences, most mixed code first: the ways with their counts, a recommended way, and the level that could hold it (shared primitive, lint rule, structure test, recipe skill, standards line)

   Every divergence in a group report is an entry, part of one, or dropped for a reason you can say.
