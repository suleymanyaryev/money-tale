# Building a spec with several agents

What this repo adds to the skill `implement-spec`.

## The main session

- The integration branch is the branch of the spec, checked out in the main session's worktree. Agents' worktrees start from its local tip (`worktree.baseRef` in `.claude/settings.json`).
- Give every implementer the brief below by its path, with its ticket's path and what a finished ticket found that this one needs.
- Merge a finished branch yourself: `git merge --no-ff`. When `git diff --quiet HEAD <branch>` holds, the code is what the agent tested, and its checks count. Otherwise run `pnpm typecheck` and the test files that the merge touched, in Vitest and Bun. Start a merger subagent only for a conflict.
- Collect what the user has to decide in one list, each with a default that the work goes on with. Ask it once, before the changelog session. Ask earlier only when a wrong default would throw away a ticket's work.
- The last ticket, or the fixes of the review, runs the full checks. Then resolve the tickets, hold the changelog session, and squash the branch to three or four commits whose content is the same (`git diff` against the old tip is empty).
- Remove an agent's worktree and branch once `git merge-base --is-ancestor <branch> HEAD` holds and the worktree is clean. A merge that stopped on a conflict is not merged yet.

## The brief of an implementer

1. Work only in your own worktree. Confirm that the tip of the integration branch is in it (`git merge-base --is-ancestor <integration branch> HEAD`), then run `pnpm install --frozen-lockfile`.
2. Read `docs/architecture.md`, `CODING_STANDARDS.md`, the spec and your ticket. Look up the parts you touch in `docs/code-map.md`. Other tickets are built in parallel, so build only yours.
3. Keep temporary files in a folder of your own, named after your ticket, inside the scratchpad: all agents of a session share it. To look at the built app, use `pnpm app:shot` (`AGENTS.md`, "Checks").
4. When a look must stay, take the pictures before the change (`AGENTS.md`, "Stories").
5. Build with the skill `tdd`. The spec's "Testing Decisions" settle where to test.
6. Check what you touched, as `AGENTS.md`, "Checks" says: typecheck, ESLint, Bun and Vitest side by side in one command, with `--maxWorkers=4` for Vitest. Leave `pnpm check` and full runs to the integration branch, and e2e to a ticket that names it. Format with `bun fmt <files>`.
7. In your ticket, tick each criterion you saw hold and write `## Answer`: what was built, and each deviation or unmet criterion with its reason. Leave `Status:` to the main session.
8. Commit on your own branch, merge the tip of the integration branch into it, and check again if that brought something in. Leave the worktree clean and in place. Leave pushing, stashing, `CHANGELOG.md` and the lint config alone.
9. Where the ticket contradicts the code, take the smallest reading that fits the spec and report it. Stop and report a decision that changes what the user sees and is not in the spec.
10. Report in 15 lines at most: branch, tip, worktree, checks with their results, criteria not met, deviations, and what a later ticket must know.
