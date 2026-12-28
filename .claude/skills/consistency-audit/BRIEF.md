# Consistency audit: brief for one group

## Goal
This repo (React, Vite, TypeScript, PowerSync, Zustand, react-hook-form, Tailwind) was built milestone by milestone, and similar things may have been implemented in different ways. The owner wants to find those divergences, pick one way for each, and enforce it. You survey ONE group of files. Other agents survey the other groups with this same brief; a coordinator then compares the reports across groups. So your main product is an exact description of HOW each recurring thing is done in your group, plus any divergences inside your group.

This is not a bug hunt, not an architecture review and not a style opinion piece. Report only what is recurring: a thing that is done at least twice in your group, or that every feature obviously must do somehow.

## Rules
- Read-only. Change no file in the repo. Run no pnpm, bun, node, test, lint or build command (several agents share one laptop). Use only cat/sed/grep/find/wc/ls.
- First read `docs/architecture.md` and `CODING_STANDARDS.md` (short). They hold the ways that are already decided. When a file in your group departs from a documented way, say so; when the document is silent, say that.
- Skip `*.test.ts(x)` and `*.stories.tsx` files.
- Open every other file in your group. If you skipped any, list them at the end.
- Every claim carries evidence: a path with a line number, and a count ("7 of 9 forms") wherever a count is possible. Get counts with grep, not from memory.
- Do not recommend a way. Describe.

## Topics
For each topic that occurs in your group, describe the way(s) it is done. Leave out a topic that does not occur.

1. **Forms**: use of react-hook-form or not; `checkResolver`; `values` and `resetOptions`; `register` against `Controller`; where field errors are shown and with what component; how submit, save failure and Cancel are handled; what happens after a save (reset, focus, close).
2. **Writes and their failures**: how a component or util calls a write in `@/db`; `attempt`/`undo` from `@/shared/undo` against a hand-written try/catch or `.catch`; how `IntegrityError` and `NameTakenError` are handled; how the Undo message is worded and raised; where these functions live (utils, component, hook).
3. **Stores**: shape of each Zustand store (`create` call, state fields, whether actions sit in the store or in utils); naming of the file, hook and fields; how components read them (selector or whole store); "request" or "signal" stores (a counter raised to ask for something) and their shape.
4. **Commands**: shape of `commands.ts`; how commands are registered; naming of ids and labels; how "enabled" or "when" is expressed; where the command's action lives.
5. **Page and pane structure**: how a page builds its list and pane; how the chosen row is held (store, URL, state); list keyboard handling; focus helpers; empty states; how a page reads its data and hands it down.
6. **Reading data**: where queries from `@/db` are run (page, component, hook); which hook is used; how loading, empty and error states are treated; where derived data is computed.
7. **Dialogs, confirmations and popups**: delete and merge confirmations, dialogs, popovers: which primitive, how open state is held, how they close and where focus returns.
8. **Logic functions**: result shapes (for example a draft or a reason, a tagged union, null, a thrown error); how reasons or error texts are represented (string, key, object); naming (`check…`, `read…`, `to…`); how types are declared and exported.
9. **Naming and file conventions**: file names against export names; one component per file or not; named against default exports; `type` against `interface`; function declarations against arrow functions for components, hooks and helpers; props type naming; hook names; where types live.
10. **User-facing text**: where the strings live (inline, constants, a messages file); how the same message is worded in different places.
11. **Styling**: use of `cn`/`clsx`; long class strings repeated across files (quote them); variants handled by props against copied markup; raw elements where a `@/shared/ui` primitive exists.
12. **Dates, money, quantities, ids**: how ids are made; how today's date is taken; how amounts are parsed and formatted; direct use of `Date`, `Intl` or `Number` where a `@/shared` helper exists.
13. **Database functions** (only for `src/db`): naming of queries and writes; how a query is defined and exported; use of a write transaction; return values; how errors are thrown; how undo functions are shaped; row types and how rows are mapped; where ids and timestamps are set.
14. **Shared primitives** (only for `src/shared`, `src/app`, `src/routes`): the props conventions of UI primitives (naming of `value`/`onChange`/`onValueChange`, `className` passthrough, refs, sizes and variants); two primitives or helpers that do nearly the same job; how routes mount pages and check search params.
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
