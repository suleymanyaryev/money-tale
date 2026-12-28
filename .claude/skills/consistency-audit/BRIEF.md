# Consistency audit: brief for one group

## Goal
This repo was built milestone by milestone, and similar things may have been done in different ways. You survey ONE group of files; other agents survey the rest with this same brief, and a coordinator compares the reports. So describe exactly HOW each recurring thing is done in your group, and list the variants inside it.

Report only what recurs: done at least twice in your group, or something every feature must do somehow. This is not a bug hunt or an architecture review.

## Rules
- Read-only. Change no file in the repo. Run no pnpm, bun, node, test, lint or build command (several agents share one laptop). Use only cat/sed/grep/find/wc/ls.
- First read `docs/architecture.md` and `CODING_STANDARDS.md` (short). They hold the ways that are already decided. When a file in your group departs from a documented way, say so; when the document is silent, say that.
- Skip `*.test.ts(x)` and `*.stories.tsx` files.
- Open every other file in your group. If you skipped any, list them at the end.
- Every claim carries evidence: a path with a line number, and a count ("7 of 9 forms") wherever a count is possible. Get counts with grep, not from memory.
- Do not recommend a way. Describe.

## Topics
For each topic that occurs in your group, describe the way(s) it is done. Leave out a topic that does not occur.

1. **Forms**: react-hook-form or not; initial values and reset options; `register` against `Controller`; where field errors show; submit, save failure, Cancel; what happens after a save.
2. **Writes and their failures**: where a write in `@/db` is called; `attempt`/`undo` against a hand-written catch; how `IntegrityError` and `NameTakenError` are handled; how the Undo message is raised.
3. **Stores**: shape of each Zustand store; where `setState` is called; naming; selector or whole store; the shape of "request" stores, which ask another part to do something.
4. **Commands**: shape of `commands.ts`; ids and titles; how "cannot run" is expressed; where the action lives.
5. **Page and pane structure**: who builds the list and the pane; where the chosen row is held; list keys; focus helpers; empty states.
6. **Reading data**: where queries run (page, component, hook); loading, empty and error states; where derived data is computed.
7. **Dialogs, confirmations and popups**: which primitive; where the open state is held; how they close and where the focus returns.
8. **Logic functions**: result shapes; how a reason is represented; naming (`check…`, `read…`); how types are declared.
9. **Naming and file conventions**: file against export names; components per file; `type` against `interface`; declarations against arrows; props types; where types live.
10. **User-facing text**: where the strings live; the same message worded differently.
11. **Styling**: long class strings repeated across files (quote them); raw elements where a `@/shared/ui` primitive exists.
12. **Dates, money, quantities, ids**: how ids and today's date are made; direct use of `Date`, `Intl` or `Number` where a `@/shared` helper exists.
13. **Database functions** (only `src/db`): naming and shape of queries and writes; arguments and return values; how errors are thrown; how undo is shaped; row types.
14. **Shared primitives** (only `src/shared`, `src/app`, `src/routes`): props conventions of UI primitives; two primitives or helpers that do nearly the same job; how routes mount pages.
15. **Anything else** that recurs and is done in more than one way.

## Output
Write your report as Markdown to the file named in your task, then reply with only: the file path, the three divergences you judge largest, and any files you skipped.

Report format, at most about 1,500 words:

```
# <group name>
Files read: <n>

## <topic number and name>
**How it is done:** <the dominant way, with 2-3 path:line examples and a count>
**Variants:** <each other way, with every file that uses it, path:line>
**Against the docs:** <departures from docs/architecture.md or CODING_STANDARDS.md, or "docs silent", or "matches">
```

Be exact and brief. A variant list with paths is worth more than prose.
