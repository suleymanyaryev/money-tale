---
name: consistency-audit
description: Find where the code does the same job in more than one way, and write the list of divergences for the user to settle.
disable-model-invocation: true
---

A **divergence** is one job done in more than one way. The audit finds divergences and describes them; it decides nothing and changes no source file. The user settles each one afterwards, and only then does a rule or a migration follow.

No subagent can see a divergence between its files and files it did not read. So each subagent **describes** how every topic is done in its own group, and you find the divergences by comparing the descriptions.

1. **Scope.** Take the scope the user named. Without one, ask: the source (`src/features`, `src/shared`, `src/db`, `src/app`, `src/routes`), or the tests, stories and `e2e`. Read the last audit under `.scratch/` first, so that its settled decisions are not reported again. The step is done when you can name every folder in scope and every folder left out.

2. **Group.** Count the files in scope with `find`. Split them into groups of 50 to 80 files, keeping together the code that does the same kind of job (three features that each have a list and a pane), and splitting a large feature by its folders. The step is done when every file in scope belongs to exactly one group.

3. **Brief.** Copy [BRIEF.md](BRIEF.md) to the scratchpad and fit it to the scope: its topics are written for the source, so for tests or stories replace them with the things those files do again and again. Keep the rules and the output format as they are.

4. **Survey.** Start one subagent per group, all in one message, with the model and effort the user asked for. Each prompt names the brief's path, the group's folders, the topics that matter most there, and the path of its report in the scratchpad. Wait for all of them.

5. **Compare.** Read every report in full. A divergence is a topic where two groups describe different ways, or where one group lists variants. Count each one again yourself with grep; a count you could not confirm is left out or marked as the subagent's. Set aside what looks like a defect and not a style: read that code yourself, and say that it was not reproduced.

6. **Write** `.scratch/<effort>/audit.md`, and copy the group reports to `.scratch/<effort>/groups/`:
   - how it was made, and what was not read
   - possible defects, each with its path
   - what is already consistent, so that it is not reopened
   - the divergences, ordered by how much mixed code each causes. Each gives the ways found with their counts, a recommended way, and the level that could hold it: a shared primitive that leaves one way, a lint rule, a structure test, a recipe skill, or a line in `CODING_STANDARDS.md`
   - what the audit did not cover

   The step is done when every divergence in a group report is either an entry, part of an entry, or dropped for a reason you can say.

7. **Report** the path, the largest divergences and the possible defects. The recommendations are proposals: the user settles them, usually with `/grill-with-docs` over the file, and the decisions are added to it under a `## Decisions` heading.
